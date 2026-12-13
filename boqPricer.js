import * as XLSX from "xlsx";

export function recalculateBoqLines(lines) {
  const normalized = lines.map((line, index) => {
    const qty = Math.max(0, Number(line.qty) || 0);
    const unitRate = Math.max(0, Number(line.unitRate) || 0);
    return {
      id: line.id || `row-${index + 1}`,
      itemNo: String(line.itemNo || index + 1),
      description: String(line.description || ""),
      unit: String(line.unit || "item"),
      qty,
      unitRate,
      lineTotal: +(qty * unitRate).toFixed(2),
      confidence: line.confidence || "matched",
      note: String(line.note || ""),
    };
  });

  const subtotal = +normalized.reduce((sum, row) => sum + row.lineTotal, 0).toFixed(2);
  const contingency = +(subtotal * 0.12).toFixed(2);
  const vat = +((subtotal + contingency) * 0.15).toFixed(2);
  const grandTotal = +(subtotal + contingency + vat).toFixed(2);

  return { lines: normalized, subtotal, contingency, vat, grandTotal };
}

export async function priceBoqDocument() {
  throw new Error(
    "AI BOQ pricing is disabled in this prototype until a secure server-side reader is configured."
  );
}

export function exportPricedBoqToExcel(boqResult) {
  const rows = boqResult.lines.map((row) => ({
    Item: row.itemNo,
    Description: row.description,
    Unit: row.unit,
    Qty: row.qty,
    "Unit Rate (ZAR)": row.unitRate,
    "Amount (ZAR)": row.lineTotal,
    Status: row.confidence,
    Notes: row.note,
  }));

  rows.push(
    { Item: "", Description: "Subtotal (excl. VAT)", "Amount (ZAR)": boqResult.subtotal },
    { Item: "", Description: "Contingency (12%)", "Amount (ZAR)": boqResult.contingency },
    { Item: "", Description: "VAT (15%)", "Amount (ZAR)": boqResult.vat },
    { Item: "", Description: "Grand Total (incl. VAT)", "Amount (ZAR)": boqResult.grandTotal }
  );

  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Priced BOQ");
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(book, `priced-boq-${stamp}.xlsx`);
}
