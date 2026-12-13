import { jsPDF } from "jspdf";
import { drawProgrammeInPdf } from "./readProgramme";

const THEME = {
  headerBg: Array.of(11, 15, 20),
  headerText: Array.of(243, 246, 249),
  headerMuted: Array.of(154, 167, 180),
  bg: Array.of(244, 246, 248),
  card: Array.of(255, 255, 255),
  rowAlt: Array.of(237, 241, 244),
  text: Array.of(17, 20, 23),
  green: Array.of(115, 194, 71),
  greenSoft: Array.of(226, 240, 217),
  border: Array.of(208, 213, 218),
};
function loadDarkHeaderLogo(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const w = img.naturalWidth || 300;
      const h = img.naturalHeight || 150;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const frame = ctx.getImageData(0, 0, w, h);
      const px = frame.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const isGreen = g > r + 25 && g > b + 20;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (isGreen) continue;
        if (lum > 225) {
          px[i] = 11;
          px[i + 1] = 15;
          px[i + 2] = 20;
        } else {
          px[i] = 255 - r;
          px[i + 1] = 255 - g;
          px[i + 2] = 255 - b;
        }
      }
      ctx.putImageData(frame, 0, 0);
      resolve({ dataUrl: canvas.toDataURL("image/png"), ratio: w / Math.max(1, h) });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function paintPageBackground(doc, pageWidth, pageHeight) {
  doc.setFillColor(...THEME.bg);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setFillColor(...THEME.green);
  doc.rect(0, 0, pageWidth, 2.5, "F");
}

function parseSplitLine(line) {
  const match = line.match(
    /^(.+?):\s*(R[\s\u00a0]?[\d,.\s]+)\s*\(Mat:\s*(R[\s\u00a0]?[\d,.\s]+)\s*\|\s*Lab:\s*(R[\s\u00a0]?[\d,.\s]+)\)$/i
  );
  if (!match) return null;
  return {
    label: match[1].trim(),
    total: match[2].trim(),
    mat: match[3].trim(),
    lab: match[4].trim(),
  };
}

function readAllSectionLines(section) {
  const nodes = section.querySelectorAll("h2, p, h3, tr, strong + div, [data-pdf-line]");
  const seen = new Set();
  const lines = Array.from(nodes)
    .map((el) => {
      if (el.dataset?.pdfLine) return el.dataset.pdfLine;
      if (el.tagName === "TR") {
        return Array.from(el.querySelectorAll("th, td"))
          .map((cell) => (cell.textContent || "").replace(/\s+/g, " ").trim())
          .filter(Boolean)
          .join("  |  ");
      }
      if (el.tagName === "DIV" && el.parentElement) {
        const cardText = (el.parentElement.textContent || "").replace(/\s+/g, " ").trim();
        if (seen.has(el.parentElement)) return "";
        seen.add(el.parentElement);
        return cardText;
      }
      return (el.textContent || "").replace(/→/g, "->").replace(/\s+/g, " ").trim();
    })
    .filter(Boolean);

  if (lines.length > 0) return lines;
  return (section.textContent || "")
    .replace(/→/g, "->")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

export async function downloadEstimatePdf(renderUrl) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const stamp = new Date().toISOString().slice(0, 10);

  paintPageBackground(doc, pageWidth, pageHeight);

  const logo = await loadDarkHeaderLogo("/qsi.png");
  let logoW = 0;
  let actualH = 0;
  if (logo) {
    logoW = Math.min(120, 60 * logo.ratio);
    actualH = logoW / Math.max(0.1, logo.ratio);
  }

  const headerH = Math.max(32, actualH + 8);
  doc.setFillColor(...THEME.headerBg);
  doc.rect(0, 0, pageWidth, headerH, "F");
  doc.setFillColor(...THEME.green);
  doc.rect(0, headerH, pageWidth, 1.4, "F");

  if (logo) {
    doc.addImage(logo.dataUrl, "PNG", pageWidth - margin - logoW, 4, logoW, actualH);
  }

  doc.setTextColor(...THEME.headerText);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14.5);
  doc.text("QSI — QS Intelligence Estimate", margin, Math.max(18, headerH / 2 - 1));

  doc.setTextColor(...THEME.headerMuted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(
    `Generated: ${stamp}  |  ZAR (Materials & Labour)`,
    margin,
    Math.max(24, headerH / 2 + 5)
  );

  let y = headerH + 6;

  if (renderUrl && renderUrl.startsWith("data:image/")) {
    const format = renderUrl.includes("image/jpeg") ? "JPEG" : "PNG";
    const imgHeight = 64;
    doc.addImage(renderUrl, format, margin, y, contentWidth, imgHeight);
    y += imgHeight + 6;
  }

  const headings = Array.from(document.querySelectorAll("section h2"));
  const sections = headings
    .filter((h) =>
      /Homeowner Project Details|Selected Add-ons|Quantities|Materials Take-off|Standards Check|Bending Schedule/i.test(
        h.textContent || ""
      )
    )
    .map((h) => h.closest("section"))
    .filter(Boolean);

  function ensureSpace(needed) {
    if (y + needed > pageHeight - 12) {
      doc.addPage();
      paintPageBackground(doc, pageWidth, pageHeight);
      y = 12;
    }
  }
  function drawTableHeader() {
    ensureSpace(8);
    doc.setFillColor(...THEME.headerBg);
    doc.rect(margin, y, contentWidth, 7, "F");
    doc.setFillColor(...THEME.green);
    doc.rect(margin, y + 6.3, contentWidth, 0.7, "F");
    doc.setTextColor(...THEME.headerText);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("Line Item", margin + 2.5, y + 4.6);
    doc.text("Materials", margin + contentWidth - 74, y + 4.6, { align: "right" });
    doc.text("Labour", margin + contentWidth - 38, y + 4.6, { align: "right" });
    doc.text("Total", margin + contentWidth - 2.5, y + 4.6, { align: "right" });
    y += 7;
  }

  function drawSectionBanner(title) {
    ensureSpace(9);
    doc.setFillColor(...THEME.headerBg);
    doc.rect(margin, y, contentWidth, 7, "F");
    doc.setFillColor(...THEME.green);
    doc.rect(margin, y, 2.4, 7, "F");
    doc.setTextColor(...THEME.headerText);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title, margin + 4.8, y + 4.8);
    y += 8.2;
  }

  function drawMaterialHeader() {
    ensureSpace(7);
    const columns = [
      { title: "Material / item", width: 53 },
      { title: "Model qty", width: 20 },
      { title: "Waste qty", width: 20 },
      { title: "Order qty", width: 20 },
      { title: "Unit", width: 12 },
      { title: "Waste kg", width: 24 },
      { title: "Used in", width: contentWidth - 149 },
    ];
    doc.setFillColor(...THEME.headerBg);
    doc.rect(margin, y, contentWidth, 7, "F");
    doc.setTextColor(...THEME.headerText);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    let x = margin;
    for (const column of columns) {
      doc.text(column.title, x + 1.5, y + 4.6);
      x += column.width;
    }
    doc.setFillColor(...THEME.green);
    doc.rect(margin, y + 6.3, contentWidth, 0.7, "F");
    y += 7;
    return columns;
  }

  function drawMaterialTakeoff(section, title) {
    drawSectionBanner(title);

    const intro = section.querySelector(".materials-takeoff-intro");
    if (intro?.textContent?.trim()) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...THEME.text);
      const lines = doc.splitTextToSize(intro.textContent.trim(), contentWidth - 4);
      const paragraphHeight = lines.length * 3.5 + 2;
      ensureSpace(paragraphHeight);
      doc.text(lines, margin + 2, y + 3.2);
      y += paragraphHeight;
    }

    const table = section.querySelector(".materials-takeoff-table-wrap table");
    const columns = drawMaterialHeader();
    const rows = Array.from(table?.querySelectorAll("tbody tr") || []).map((row) => {
      const cells = Array.from(row.querySelectorAll("td")).map((cell) =>
        (cell.textContent || "").replace(/\s+/g, " ").trim()
      );
      return cells.slice(0, 7);
    });

    rows.forEach((cells, index) => {
      const cellLines = columns.map((column, cellIndex) =>
        doc.splitTextToSize(cells[cellIndex] || "", column.width - 3)
      );
      const lineCount = Math.max(1, ...cellLines.map((lines) => lines.length));
      const rowHeight = lineCount * 3.2 + 2.4;
      if (y + rowHeight > pageHeight - 12) {
        doc.addPage();
        paintPageBackground(doc, pageWidth, pageHeight);
        y = 12;
        drawMaterialHeader();
      }

      doc.setFillColor(...(index % 2 === 0 ? THEME.card : THEME.rowAlt));
      doc.rect(margin, y, contentWidth, rowHeight, "F");
      doc.setDrawColor(...THEME.border);
      doc.setLineWidth(0.15);
      doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...THEME.text);
      let x = margin;
      cellLines.forEach((lines, cellIndex) => {
        doc.text(lines, x + 1.5, y + 3.3);
        x += columns[cellIndex].width;
      });
      y += rowHeight;
    });

    const disclaimer = section.querySelector(".materials-takeoff-disclaimer");
    if (disclaimer?.textContent?.trim()) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(...THEME.headerMuted);
      const lines = doc.splitTextToSize(disclaimer.textContent.trim(), contentWidth - 4);
      const paragraphHeight = lines.length * 3.3 + 2;
      ensureSpace(paragraphHeight);
      doc.text(lines, margin + 2, y + 3.1);
      y += paragraphHeight;
    }
    y += 4;
  }

  for (const section of sections) {
    const sectionTitle = section.querySelector("h2")?.textContent?.trim() || "";
    if (/Materials Take-off/i.test(sectionTitle)) {
      drawMaterialTakeoff(section, sectionTitle);
      continue;
    }

    const rawLines = readAllSectionLines(section);
    let inCostTable = false;
    let rowIdx = 0;

    for (const line of rawLines) {
      if (/Include 15% SA VAT/i.test(line)) continue;

      const split = parseSplitLine(line);
      if (split) {
        if (!inCostTable) {
          drawTableHeader();
          inCostTable = true;
          rowIdx = 0;
        }
        ensureSpace(6.8);
        doc.setFillColor(...(rowIdx % 2 === 0 ? THEME.card : THEME.rowAlt));
        doc.rect(margin, y, contentWidth, 6.5, "F");
        doc.setDrawColor(...THEME.border);
        doc.setLineWidth(0.2);
        doc.line(margin, y + 6.5, margin + contentWidth, y + 6.5);

        doc.setTextColor(...THEME.text);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text(split.label, margin + 2.5, y + 4.4);
        doc.text(split.mat, margin + contentWidth - 74, y + 4.4, { align: "right" });
        doc.text(split.lab, margin + contentWidth - 38, y + 4.4, { align: "right" });
        doc.setFont("helvetica", "bold");
        doc.text(split.total, margin + contentWidth - 2.5, y + 4.4, { align: "right" });
        y += 6.5;
        rowIdx += 1;
        continue;
      }

      inCostTable = false;
      const isSectionTitle =
        /Quantities & Estimate|Standards Check & JBCC Stage Cash Flow|Steel Bending Schedule/i.test(
          line
        );
      const isGrandTotal = /Estimated Total/i.test(line);
      const isSummaryTotals =
        /Total Materials & Supply|Contingency|VAT \(15%\)|Price \/ m²|Core Build \/ m²|Stage\s+\|\s+Share/i.test(
          line
        );

      if (isSectionTitle) {
        ensureSpace(9);
        doc.setFillColor(...THEME.headerBg);
        doc.rect(margin, y, contentWidth, 7, "F");
        doc.setFillColor(...THEME.green);
        doc.rect(margin, y, 2.4, 7, "F");
        doc.setTextColor(...THEME.headerText);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(line, margin + 4.8, y + 4.8);
        y += 8.2;
        continue;
      }

      if (isGrandTotal) {
        ensureSpace(11);
        doc.setFillColor(...THEME.green);
        doc.roundedRect(margin, y + 1, contentWidth, 8.5, 1.5, 1.5, "F");
        doc.setTextColor(...THEME.headerBg);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.text(line, margin + 4, y + 6.5);
        y += 11;
        continue;
      }

      doc.setFont("helvetica", isSummaryTotals ? "bold" : "normal");
      doc.setFontSize(isSummaryTotals ? 8.6 : 8.1);
      const wrapped = doc.splitTextToSize(line, contentWidth - 5);
      const boxH = wrapped.length * 4.3 + 2.2;
      ensureSpace(boxH);

      doc.setFillColor(...(isSummaryTotals ? THEME.greenSoft : THEME.card));
      doc.rect(margin, y, contentWidth, boxH, "F");
      doc.setDrawColor(...THEME.border);
      doc.setLineWidth(0.15);
      doc.line(margin, y + boxH, margin + contentWidth, y + boxH);

      doc.setTextColor(...THEME.text);
      let textY = y + 4.2;
      for (const part of wrapped) {
        doc.text(part, margin + 2.5, textY);
        textY += 4.3;
      }
      y += boxH;
    }
    y += 4;
  }

  y = drawProgrammeInPdf(doc, margin, contentWidth, pageHeight, paintPageBackground, y);
  doc.save(`qsi-estimate-${stamp}.pdf`);
}
