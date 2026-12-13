import JSZip from "jszip";
import * as XLSX from "xlsx";
import { readProgrammeFromDom } from "./readProgramme";

const WS_REL_TYPE =
  "http://" +
  "schemas.openxmlformats.org" +
  "/officeDocument/2006/relationships/worksheet";

function indexToColLetters(index) {
  let n = index;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function normKey(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/\bno\.\s*/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function setCellNumericInXml(xml, cellRef, num) {
  const val = String(+Number(num || 0).toFixed(2));
  const cellRegex = new RegExp(
    `<c\\b[^>]*\\br="${cellRef}"(?:[^>]*\\/>|[^>]*>[\\s\\S]*?<\\/c>)`
  );
  return xml.replace(cellRegex, (cellXml) => {
    if (cellXml.endsWith("/>")) {
      const openTag = cellXml
        .replace(/\s+t="(?:s|str|inlineStr|b|e)"/g, "")
        .replace(/\s*\/>$/, ">");
      return `${openTag}<v>${val}</v></c>`;
    }
    const gt = cellXml.indexOf(">");
    const openTag = cellXml
      .slice(0, gt + 1)
      .replace(/\s+t="(?:s|str|inlineStr|b|e)"/g, "");
    const inner = cellXml.slice(gt + 1, -4);
    if (/<f\b/.test(inner)) {
      const updated = /<v>[\s\S]*?<\/v>/.test(inner)
        ? inner.replace(/<v>[\s\S]*?<\/v>/, `<v>${val}</v>`)
        : `${inner}<v>${val}</v>`;
      return `${openTag}${updated}</c>`;
    }
    return `${openTag}<v>${val}</v></c>`;
  });
}

async function resolveSheetPaths(zip) {
  const wbXml = await zip.file("xl/workbook.xml").async("string");
  const relsXml = await zip.file("xl/_rels/workbook.xml.rels").async("string");

  const relMap = new Map();
  const relRegex = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
  let m = relRegex.exec(relsXml);
  while (m) {
    relMap.set(m[1], `xl/${m[2].replace(/^\/?xl\//, "").replace(/^\//, "")}`);
    m = relRegex.exec(relsXml);
  }

  const paths = new Map();
  const sheetRegex = /<sheet\b[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g;
  m = sheetRegex.exec(wbXml);
  while (m) {
    const name = m[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
    if (relMap.get(m[2])) paths.set(name, relMap.get(m[2]));
    m = sheetRegex.exec(wbXml);
  }
  return paths;
}

export async function exportPricedBoqExcel({
  sourceFile,
  fileName,
  items,
  prelimPct,
  profitPct,
  includeVat,
}) {
  if (!sourceFile || !/\.xlsx$/i.test(sourceFile.name || "")) {
    throw new Error("Upload the original .xlsx workbook first.");
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const buffer = await sourceFile.arrayBuffer();
  const wbMeta = XLSX.read(buffer, { type: "array", cellFormula: false, cellStyles: false });
  const zip = await JSZip.loadAsync(buffer);
  const sheetPaths = await resolveSheetPaths(zip);
  const rateMultiplier = 1 + profitPct / 100;

  const bySheet = new Map();
  for (const item of items) {
    if (!bySheet.has(item.sheet)) bySheet.set(item.sheet, []);
    bySheet.get(item.sheet).push(item);
  }

  const perSheetTotals = new Map();
  const grandByMajor = new Map();
  let grandPrelims = 0;

  for (const [sheetName, sheetItems] of bySheet.entries()) {
    const xmlPath = sheetPaths.get(sheetName);
    if (!xmlPath || !zip.file(xmlPath)) continue;

    let xml = await zip.file(xmlPath).async("string");
    const byMajor = new Map();
    let sheetMeasured = 0;
    let amtColIdx = 13;

    for (const item of sheetItems) {
      const excelRow = item.rowIndex + 1;
      const sellRate = +(item.rate * rateMultiplier).toFixed(2);
      const sellAmount = +(item.qty * sellRate).toFixed(2);
      const major = Number(String(item.ref).split(".")[0]) || 0;
      amtColIdx = item.amtCol;

      xml = setCellNumericInXml(xml, `${indexToColLetters(item.rateCol + 1)}${excelRow}`, sellRate);
      xml = setCellNumericInXml(xml, `${indexToColLetters(item.amtCol + 1)}${excelRow}`, sellAmount);

      sheetMeasured = +(sheetMeasured + sellAmount).toFixed(2);
      byMajor.set(major, +((byMajor.get(major) || 0) + sellAmount).toFixed(2));
      grandByMajor.set(major, +((grandByMajor.get(major) || 0) + sellAmount).toFixed(2));
    }

    const sheetPrelim = +(sheetMeasured * (prelimPct / 100)).toFixed(2);
    const sheetExcl = +(sheetMeasured + sheetPrelim).toFixed(2);
    const sheetVat = includeVat ? +(sheetExcl * 0.15).toFixed(2) : 0;
    const sheetIncl = +(sheetExcl + sheetVat).toFixed(2);
    grandPrelims = +(grandPrelims + sheetPrelim).toFixed(2);

    const grid = XLSX.utils.sheet_to_json(wbMeta.Sheets[sheetName], {
      header: 1,
      defval: "",
      blankrows: true,
    });
    const amtColLetter = indexToColLetters(amtColIdx + 1);
    const subColLetter = indexToColLetters(amtColIdx);

    grid.forEach((row, r) => {
      if (!Array.isArray(row)) return;
      const c0 = String(row[0] ?? "").trim();
      const c1 = String(row[1] ?? "").trim();
      const excelRow = r + 1;
      if (c0 === "A" && /preliminaries/i.test(c1)) {
        xml = setCellNumericInXml(xml, `${amtColLetter}${excelRow}`, sheetPrelim);
      } else if (/^\d{1,2}$/.test(c0) && Number(c0) >= 1 && Number(c0) <= 18) {
        xml = setCellNumericInXml(xml, `${subColLetter}${excelRow}`, byMajor.get(Number(c0)) || 0);
      } else if (c0 === "I") {
        xml = setCellNumericInXml(xml, `${amtColLetter}${excelRow}`, sheetExcl);
      } else if (c0 === "J") {
        xml = setCellNumericInXml(xml, `${amtColLetter}${excelRow}`, sheetVat);
      } else if (c0 === "K") {
        xml = setCellNumericInXml(xml, `${amtColLetter}${excelRow}`, sheetIncl);
      }
    });

    zip.file(xmlPath, xml);
    perSheetTotals.set(normKey(sheetName), {
      prelim: sheetPrelim,
      byMajor,
      excl: sheetExcl,
      vat: sheetVat,
      incl: sheetIncl,
    });
  }

  const grandMeasured = Array.from(grandByMajor.values()).reduce((s, v) => s + v, 0);
  const grandExcl = +(grandMeasured + grandPrelims).toFixed(2);
  const grandVat = includeVat ? +(grandExcl * 0.15).toFixed(2) : 0;
  const grandIncl = +(grandExcl + grandVat).toFixed(2);

  for (const sheetName of wbMeta.SheetNames) {
    if (!/summary/i.test(sheetName)) continue;
    const xmlPath = sheetPaths.get(sheetName);
    if (!xmlPath || !zip.file(xmlPath)) continue;

    let xml = await zip.file(xmlPath).async("string");
    const grid = XLSX.utils.sheet_to_json(wbMeta.Sheets[sheetName], {
      header: 1,
      defval: "",
      blankrows: true,
    });

    if (!/breakdown/i.test(sheetName)) {
      grid.forEach((row, r) => {
        if (!Array.isArray(row)) return;
        const c0 = String(row[0] ?? "").trim();
        const c1 = String(row[1] ?? "").trim();
        const lastCol = indexToColLetters(Math.max(3, row.length));
        const excelRow = r + 1;
        if (/preliminaries and general/i.test(c1) && c0 !== "A") {
          xml = setCellNumericInXml(xml, `${lastCol}${excelRow}`, grandPrelims);
        } else if (/^\d{1,2}$/.test(c0)) {
          xml = setCellNumericInXml(xml, `${lastCol}${excelRow}`, grandByMajor.get(Number(c0)) || 0);
        } else if (c0 === "I") {
          xml = setCellNumericInXml(xml, `${lastCol}${excelRow}`, grandExcl);
        } else if (c0 === "J") {
          xml = setCellNumericInXml(xml, `${lastCol}${excelRow}`, grandVat);
        } else if (c0 === "K") {
          xml = setCellNumericInXml(xml, `${lastCol}${excelRow}`, grandIncl);
        }
      });
    } else {
      const hdrIdx = grid.findIndex(
        (r) =>
          Array.isArray(r) &&
          r.some((c) => /unit\s*no\.?\s*\d+|common\s*property/i.test(String(c)))
      );
      if (hdrIdx >= 0) {
        const unitCols = [];
        grid[hdrIdx].forEach((cell, cIdx) => {
          const target = normKey(cell);
          if (!target) return;
          const match = Array.from(perSheetTotals.entries()).find(
            ([k]) => k === target || k.startsWith(target) || target.startsWith(k)
          );
          if (match) unitCols.push({ colLetter: indexToColLetters(cIdx + 1), totals: match[1] });
        });
        for (let r = hdrIdx + 1; r < grid.length; r += 1) {
          const row = grid[r];
          if (!Array.isArray(row)) continue;
          const c0 = String(row[0] ?? "").trim();
          const c1 = String(row[1] ?? "").trim();
          const excelRow = r + 1;
          for (const uc of unitCols) {
            if (/preliminaries and general/i.test(c1) && c0 !== "A") {
              xml = setCellNumericInXml(xml, `${uc.colLetter}${excelRow}`, uc.totals.prelim);
            } else if (/^\d{1,2}$/.test(c0)) {
              xml = setCellNumericInXml(
                xml,
                `${uc.colLetter}${excelRow}`,
                uc.totals.byMajor.get(Number(c0)) || 0
              );
            } else if (c0 === "I") {
              xml = setCellNumericInXml(xml, `${uc.colLetter}${excelRow}`, uc.totals.excl);
            } else if (c0 === "J") {
              xml = setCellNumericInXml(xml, `${uc.colLetter}${excelRow}`, uc.totals.vat);
            } else if (c0 === "K") {
              xml = setCellNumericInXml(xml, `${uc.colLetter}${excelRow}`, uc.totals.incl);
            }
          }
        }
      }
    }

    zip.file(xmlPath, xml);
  }

  const prog = readProgrammeFromDom();
  if (prog) {
    const weekCols = Array.from({ length: prog.totalWeeks }, (_, i) => `W${i + 1}`);
    const aoa = [
      ["QSI — Indicative Construction Programme (Gantt)"],
      [prog.summary],
      [],
      ["Activity / Unit", "Start Wk", "Duration (Wks)", "Target Finish", ...weekCols],
      ...prog.rows.map((r) => [
        r.label,
        r.startWeek,
        r.durationWeeks,
        r.finish,
        ...weekCols.map((_, idx) => {
          const wk = idx + 1;
          return wk >= r.startWeek && wk < r.startWeek + r.durationWeeks ? "■" : "";
        }),
      ]),
    ];
    const progWb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(progWb, XLSX.utils.aoa_to_sheet(aoa), "Programme");
    const progZip = await JSZip.loadAsync(
      XLSX.write(progWb, { bookType: "xlsx", type: "array" })
    );
    const progSheetXml = await progZip.file("xl/worksheets/sheet1.xml").async("string");
    zip.file("xl/worksheets/sheetProgramme.xml", progSheetXml);

    const wbXml = await zip.file("xl/workbook.xml").async("string");
    zip.file(
      "xl/workbook.xml",
      wbXml.replace(
        "</sheets>",
        '<sheet name="Programme" sheetId="99" r:id="rIdProg"/></sheets>'
      )
    );

    const relsXml = await zip.file("xl/_rels/workbook.xml.rels").async("string");
    zip.file(
      "xl/_rels/workbook.xml.rels",
      relsXml.replace(
        "</Relationships>",
        `<Relationship Id="rIdProg" Type="${WS_REL_TYPE}" Target="worksheets/sheetProgramme.xml"/></Relationships>`
      )
    );

    const ctXml = await zip.file("[Content_Types].xml").async("string");
    zip.file(
      "[Content_Types].xml",
      ctXml.replace(
        "</Types>",
        '<Override PartName="/xl/worksheets/sheetProgramme.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'
      )
    );
  }

  zip.remove("xl/calcChain.xml");
  if (zip.file("[Content_Types].xml")) {
    const ct = await zip.file("[Content_Types].xml").async("string");
    zip.file(
      "[Content_Types].xml",
      ct.replace(/<Override[^>]*calcChain\.xml[^>]*\/>/g, "")
    );
  }
  if (zip.file("xl/_rels/workbook.xml.rels")) {
    const rels = await zip.file("xl/_rels/workbook.xml.rels").async("string");
    zip.file(
      "xl/_rels/workbook.xml.rels",
      rels.replace(/<Relationship[^>]*calcChain\.xml[^>]*\/>/g, "")
    );
  }
  if (zip.file("xl/workbook.xml")) {
    const wbXml = await zip.file("xl/workbook.xml").async("string");
    zip.file(
      "xl/workbook.xml",
      /<calcPr\b[^>]*\/>/.test(wbXml)
        ? wbXml.replace(/<calcPr\b[^>]*\/>/, '<calcPr fullCalcOnLoad="1"/>')
        : wbXml.replace("</workbook>", '<calcPr fullCalcOnLoad="1"/></workbook>')
    );
  }

  const outBlob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  const url = URL.createObjectURL(outBlob);
  const link = document.createElement("a");
  link.href = url;
  const baseName = String(fileName || "tender-boq").replace(/\.xlsx$/i, "");
  link.download = `${baseName}-QSI-Priced-${stamp}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
