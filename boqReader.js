import * as XLSX from "xlsx";
import {
  ITEM_CODE,
  VALID_UNIT,
  parseNum,
  rateForBoqItem,
  sectionFromCode,
} from "./boqRates";

function collectFullDescription(rows, startRow) {
  const parts = [String(rows[startRow]?.[1] ?? "").replace(/\s+/g, " ").trim()];
  for (let next = startRow + 1; next < Math.min(rows.length, startRow + 6); next += 1) {
    const nextRow = rows[next];
    if (!Array.isArray(nextRow)) break;
    const nextCode = String(nextRow[0] ?? "").trim();
    const nextText = String(nextRow[1] ?? "").replace(/\s+/g, " ").trim();
    if (nextCode || !nextText || nextText.startsWith("-") || /^unit$/i.test(nextText)) break;
    parts.push(nextText);
  }
  return parts.filter(Boolean).join(" ");
}

function findUnitRowAndCol(rows, startRow) {
  for (let offset = 0; offset <= 2; offset += 1) {
    const targetIdx = startRow + offset;
    const candidate = rows[targetIdx];
    if (!Array.isArray(candidate)) continue;
    if (offset > 0 && String(candidate[0] ?? "").trim()) break;
    const unitIdx = candidate.findIndex(
      (c, idx) => idx >= 2 && VALID_UNIT.test(String(c ?? "").trim())
    );
    if (unitIdx !== -1) {
      return { targetRowIdx: targetIdx, row: candidate, unitIdx };
    }
  }
  return null;
}

async function readExcelBoq(file, prices, onProgress) {
  const wb = XLSX.read(await file.arrayBuffer(), {
    type: "array",
    cellFormula: false,
    cellStyles: false,
  });
  const items = [];

  for (let i = 0; i < wb.SheetNames.length; i += 1) {
    const sheetName = wb.SheetNames[i];
    if (/summary|contents|notes|scope|takeoff|room/i.test(sheetName)) continue;
    onProgress(`Reading sheet ${i + 1} of ${wb.SheetNames.length}: ${sheetName}...`);

    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
      header: 1,
      defval: "",
      blankrows: true,
    });

    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;
      const code = String(row[0] ?? "").trim();
      const firstLine = String(row[1] ?? "").replace(/\s+/g, " ").trim();
      if (!ITEM_CODE.test(code) || !firstLine || firstLine.startsWith("-")) continue;

      const located = findUnitRowAndCol(rows, r);
      if (!located) continue;

      const unit = String(located.row[located.unitIdx]).trim();
      const qty = parseNum(located.row[located.unitIdx + 1]);
      if (!Number.isFinite(qty) || qty <= 0) continue;

      const fullDesc = collectFullDescription(rows, r);
      const rawRate = parseNum(located.row[located.unitIdx + 2]);
      const quotedRate = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : null;
      const rate = rateForBoqItem(fullDesc, unit, quotedRate, prices);
      const roundedQty = +qty.toFixed(2);

      items.push({
        sheet: sheetName,
        rowIndex: located.targetRowIdx,
        rateCol: located.unitIdx + 2,
        amtCol: located.unitIdx + 3,
        section: sectionFromCode(code),
        ref: code,
        description: fullDesc,
        unit,
        qty: roundedQty,
        rate,
        total: +(roundedQty * rate).toFixed(2),
      });
    }
  }
  return items;
}

export async function readFullBoqFile(file, prices, onProgress) {
  if (/\.(xlsx|xls|csv|ods)$/i.test(file.name || "")) {
    return readExcelBoq(file, prices, onProgress);
  }
  throw new Error(
    "PDF BOQ analysis is disabled in this prototype. Use an Excel/CSV BOQ or enter the lines manually."
  );
}
