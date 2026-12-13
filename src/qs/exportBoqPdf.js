import { jsPDF } from "jspdf";
import { formatZar } from "../data/prices";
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

function paintPage(doc, pageWidth, pageHeight) {
  doc.setFillColor(...THEME.bg);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setFillColor(...THEME.green);
  doc.rect(0, 0, pageWidth, 2.5, "F");
}

function loadDarkLogo(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = img.naturalWidth || 300;
      const h = img.naturalHeight || 150;
      const canvas = document.createElement("canvas");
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

export async function exportPricedBoqPdf({
  fileName,
  items,
  prelimPct,
  profitPct,
  includeVat,
}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const stamp = new Date().toISOString().slice(0, 10);

  paintPage(doc, pageWidth, pageHeight);

  const logo = await loadDarkLogo("/qsi.png");
  let logoW = 0;
  let actualH = 0;
  if (logo) {
    logoW = Math.min(90, 42 * logo.ratio);
    actualH = logoW / Math.max(0.1, logo.ratio);
  }
  const headerH = Math.max(30, actualH + 8);
  doc.setFillColor(...THEME.headerBg);
  doc.rect(0, 0, pageWidth, headerH, "F");
  doc.setFillColor(...THEME.green);
  doc.rect(0, headerH, pageWidth, 1.4, "F");

  if (logo) {
    doc.addImage(logo.dataUrl, "PNG", pageWidth - margin - logoW, 4, logoW, actualH);
  }

  doc.setTextColor(...THEME.headerText);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text("QSI — Priced Tender BOQ", margin, 14);
  doc.setTextColor(...THEME.headerMuted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `Source: ${fileName || "Uploaded BOQ"}  |  Date: ${stamp}  |  P&Gs: ${prelimPct}%  |  Profit: ${profitPct}%`,
    margin,
    21
  );

  let y = headerH + 6;
  const rateMultiplier = 1 + profitPct / 100;

  function ensureSpace(needed) {
    if (y + needed > pageHeight - 12) {
      doc.addPage();
      paintPage(doc, pageWidth, pageHeight);
      y = 12;
    }
  }

  const grouped = items.reduce((acc, row) => {
    const key = row.section || "Other";
    if (!acc[key]) acc[key] = Array.of();
    acc[key].push(row);
    return acc;
  }, {});

  let netCostTotal = 0;

  for (const [sectionName, rows] of Object.entries(grouped)) {
    const secNet = rows.reduce((s, r) => s + r.qty * r.rate, 0);
    const secQuoted = rows.reduce(
      (s, r) => s + r.qty * +(r.rate * rateMultiplier).toFixed(2),
      0
    );
    netCostTotal = +(netCostTotal + secNet).toFixed(2);

    ensureSpace(14);
    doc.setFillColor(...THEME.headerBg);
    doc.rect(margin, y, contentWidth, 6.8, "F");
    doc.setFillColor(...THEME.green);
    doc.rect(margin, y, 2.2, 6.8, "F");
    doc.setTextColor(...THEME.headerText);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(sectionName, margin + 4, y + 4.6);
    doc.text(formatZar(secQuoted), margin + contentWidth - 2.5, y + 4.6, {
      align: "right",
    });
    y += 6.8;

    doc.setFillColor(...THEME.greenSoft);
    doc.rect(margin, y, contentWidth, 5.5, "F");
    doc.setTextColor(...THEME.text);
    doc.setFontSize(7.5);
    doc.text("Ref / Sheet & Description", margin + 2, y + 3.8);
    doc.text("Qty", margin + contentWidth - 54, y + 3.8, { align: "right" });
    doc.text("Quote Rate", margin + contentWidth - 28, y + 3.8, { align: "right" });
    doc.text("Amount", margin + contentWidth - 2, y + 3.8, { align: "right" });
    y += 5.5;

    rows.forEach((row, idx) => {
      const sellRate = +(row.rate * rateMultiplier).toFixed(2);
      const sellTotal = +(row.qty * sellRate).toFixed(2);
      const label = `${row.sheet} ${row.ref} — ${row.description}`;
      const wrapped = doc.splitTextToSize(label, contentWidth - 78);
      const rowH = Math.max(5.5, wrapped.length * 3.6 + 1.8);
      ensureSpace(rowH);

      doc.setFillColor(...(idx % 2 === 0 ? THEME.card : THEME.rowAlt));
      doc.rect(margin, y, contentWidth, rowH, "F");
      doc.setDrawColor(...THEME.border);
      doc.setLineWidth(0.15);
      doc.line(margin, y + rowH, margin + contentWidth, y + rowH);

      doc.setTextColor(...THEME.text);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.3);
      doc.text(wrapped, margin + 2, y + 3.6);
      doc.text(`${row.qty} ${row.unit}`, margin + contentWidth - 54, y + 3.6, {
        align: "right",
      });
      doc.text(formatZar(sellRate), margin + contentWidth - 28, y + 3.6, {
        align: "right",
      });
      doc.setFont("helvetica", "bold");
      doc.text(formatZar(sellTotal), margin + contentWidth - 2, y + 3.6, {
        align: "right",
      });
      y += rowH;
    });

    y += 3.5;
  }

  const measuredQuoted = +items
    .reduce((sum, r) => sum + r.qty * +(r.rate * rateMultiplier).toFixed(2), 0)
    .toFixed(2);
  const contractorProfit = +(measuredQuoted - netCostTotal).toFixed(2);
  const prelimsCost = +(measuredQuoted * (prelimPct / 100)).toFixed(2);
  const tenderExclVat = +(measuredQuoted + prelimsCost).toFixed(2);
  const vatAmount = includeVat ? +(tenderExclVat * 0.15).toFixed(2) : 0;
  const tenderFinal = +(tenderExclVat + vatAmount).toFixed(2);

  const summaryRows = Array.of(
    Array.of("Measured Net Cost (Excl. Profit & VAT)", formatZar(netCostTotal)),
    Array.of(`Contractor Profit & Overhead (${profitPct}%)`, formatZar(contractorProfit)),
    Array.of(`Preliminaries & General (${prelimPct}%)`, formatZar(prelimsCost)),
    Array.of("Tender Subtotal (Excl. VAT)", formatZar(tenderExclVat))
  );
  if (includeVat) {
    summaryRows.push(Array.of("SA VAT (15%)", formatZar(vatAmount)));
  }

  ensureSpace(summaryRows.length * 6.5 + 14);
  for (const pair of summaryRows) {
    doc.setFillColor(...THEME.card);
    doc.rect(margin, y, contentWidth, 6, "F");
    doc.setDrawColor(...THEME.border);
    doc.line(margin, y + 6, margin + contentWidth, y + 6);
    doc.setTextColor(...THEME.text);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(pair[0], margin + 3, y + 4.1);
    doc.text(pair[1], margin + contentWidth - 3, y + 4.1, { align: "right" });
    y += 6;
  }

  doc.setFillColor(...THEME.green);
  doc.roundedRect(margin, y + 1.5, contentWidth, 8.5, 1.5, 1.5, "F");
  doc.setTextColor(...THEME.headerBg);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(
    includeVat ? "TOTAL TENDER QUOTE (INCL. 15% VAT)" : "TOTAL TENDER QUOTE (EXCL. VAT)",
    margin + 3.5,
    y + 7
  );
  doc.text(formatZar(tenderFinal), margin + contentWidth - 3.5, y + 7, {
    align: "right",
  });
  y += 12;

  y = drawProgrammeInPdf(doc, margin, contentWidth, pageHeight, paintPage, y);
  doc.save(`qsi-priced-boq-${stamp}.pdf`);
}
