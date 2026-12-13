export function readProgrammeFromDom() {
  const heading = Array.from(document.querySelectorAll("section h2")).find((h) =>
    /Indicative Construction Programme/i.test(h.textContent || "")
  );
  const section = heading?.closest("section");
  if (!section) return null;

  const rows = Array.from(section.querySelectorAll("tbody tr")).map((tr) => {
    const cells = tr.querySelectorAll("td");
    const inputs = tr.querySelectorAll("input");
    return {
      label: (cells[0]?.textContent || "").trim(),
      startWeek: Math.max(1, Number(inputs[0]?.value) || 1),
      durationWeeks: Math.max(1, Number(inputs[1]?.value) || 1),
      finish: (cells[4]?.textContent || "").trim(),
    };
  });

  if (rows.length === 0) return null;
  const totalWeeks = Math.max(
    4,
    ...rows.map((r) => r.startWeek + r.durationWeeks - 1)
  );
  const summary =
    Array.from(section.querySelectorAll("p"))
      .map((p) => (p.textContent || "").replace(/\s+/g, " ").trim())
      .find((t) => /Indicative Duration/i.test(t)) || "";

  return { rows, totalWeeks, summary };
}

function drawProgrammeBanner(doc, margin, contentWidth, y, title) {
  doc.setFillColor(11, 15, 20);
  doc.rect(margin, y, contentWidth, 7, "F");
  doc.setFillColor(115, 194, 71);
  doc.rect(margin, y, 2.4, 7, "F");
  doc.setTextColor(243, 246, 249);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(title, margin + 4.8, y + 4.7);
  return y + 7;
}

export function drawProgrammeInPdf(doc, margin, contentWidth, pageHeight, paintBg, yStart) {
  const prog = readProgrammeFromDom();
  if (!prog) return yStart;

  let y = yStart + 4;
  if (y + 20 > pageHeight - 12) {
    doc.addPage();
    paintBg(doc, doc.internal.pageSize.getWidth(), pageHeight);
    y = 12;
  }

  y = drawProgrammeBanner(
    doc,
    margin,
    contentWidth,
    y,
    "Indicative Construction Programme (Gantt)"
  );

  const barX = margin + 78;
  const barW = contentWidth - 100;

  prog.rows.forEach((row, idx) => {
    if (y + 6.5 > pageHeight - 12) {
      doc.addPage();
      paintBg(doc, doc.internal.pageSize.getWidth(), pageHeight);
      y = drawProgrammeBanner(
        doc,
        margin,
        contentWidth,
        12,
        "Indicative Construction Programme (cont.)"
      );
    }
    doc.setFillColor(...(idx % 2 === 0 ? [255, 255, 255] : [237, 241, 244]));
    doc.rect(margin, y, contentWidth, 6, "F");

    doc.setTextColor(17, 20, 23);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.text(doc.splitTextToSize(row.label, 55)[0] || "", margin + 2, y + 4);
    doc.text(`W${row.startWeek} (${row.durationWeeks}w)`, margin + 59, y + 4);

    doc.setFillColor(224, 229, 234);
    doc.rect(barX, y + 1.8, barW, 2.4, "F");
    const left = ((row.startWeek - 1) / prog.totalWeeks) * barW;
    const width = Math.max(2, (row.durationWeeks / prog.totalWeeks) * barW);
    doc.setFillColor(115, 194, 71);
    doc.rect(barX + left, y + 1.8, Math.min(barW - left, width), 2.4, "F");

    doc.text(row.finish, margin + contentWidth - 2, y + 4, { align: "right" });
    y += 6;
  });

  if (prog.summary) {
    doc.setFillColor(226, 240, 217);
    doc.rect(margin, y, contentWidth, 6, "F");
    doc.setTextColor(17, 20, 23);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.text(prog.summary, margin + 2.5, y + 4);
    y += 6;
  }

  return y + 3;
}
