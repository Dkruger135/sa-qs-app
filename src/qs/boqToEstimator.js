export function buildSummaryFromBoq(boqItems = []) {
  const sheetAreas = new Map();
  const sheetFloors = new Map();
  let doorCount = 0;
  let windowCount = 0;
  let wetPoints = 0;
  let lightPoints = 0;
  let plugPoints = 0;
  let switchPoints = 0;
  let cupboardLm = 0;

  for (const row of boqItems) {
    const sheet = String(row.sheet || "Bill 1").trim();
    const d = String(row.description || "").toLowerCase();
    const u = String(row.unit || "").toLowerCase();
    const qty = Math.max(0, Number(row.qty) || 0);

    if (/door/.test(d) && !/frame|architrave|shower\s+door/.test(d) && /^no/.test(u)) {
      doorCount += qty;
    }
    if (/window/.test(d) && /^no/.test(u)) {
      windowCount += qty;
    }
    if (/geyser|sanitary|bath\b|basin|\bwc\b|toilet|shower|sink|plumbing\s+supply/.test(d)) {
      wetPoints += Math.max(1, Math.round(/^no/.test(u) ? qty : 2));
    }
    if (/light\s+point|downlight|light\s+fitting|fluorescent|chandelier|pendant|sconce/.test(d) && /^no/.test(u)) {
      lightPoints += qty;
    }
    if (/plug\s+point|pin\s+plug|isolator/.test(d) && /^no/.test(u)) {
      plugPoints += qty;
    }
    if (/light\s+switch/.test(d) && /^no/.test(u)) {
      switchPoints += qty;
    }
    if (/cupboard|kitchen\s+unit|vanity|cabinet/.test(d)) {
      cupboardLm += /m\b|lm/.test(u) ? qty : 3.2;
    }

    if (/m2|m²/.test(u) && /floor|deep\s+clean|ceiling/.test(d)) {
      const prev = sheetAreas.get(sheet) || 0;
      if (qty > prev) sheetAreas.set(sheet, qty);
    }
    if (/laminate|timber\s+floor/.test(d)) sheetFloors.set(sheet, "laminate");
    else if (/carpet/.test(d) && !sheetFloors.has(sheet)) sheetFloors.set(sheet, "carpet");
    else if (/floor\s+til/.test(d) && !sheetFloors.has(sheet)) sheetFloors.set(sheet, "tile");
  }

  const rooms = Array.from(sheetAreas.entries()).map(([sheet, rawArea]) => {
    const areaM2 = +Math.max(6, rawArea).toFixed(2);
    const length = +Math.sqrt(areaM2 * 1.25).toFixed(2);
    const width = +Math.sqrt(areaM2 / 1.25).toFixed(2);
    return {
      name: sheet,
      type: /common/i.test(sheet) ? "passage" : "living",
      length,
      width,
      areaM2,
      floorFinish: sheetFloors.get(sheet) || null,
      wallFinish: null,
      cupboardLm: null,
      fittingsNote: null,
    };
  });

  const totalArea = +rooms.reduce((sum, r) => sum + r.areaM2, 0).toFixed(2);
  const length = totalArea > 0 ? +Math.sqrt(totalArea * 1.25).toFixed(2) : null;
  const width = totalArea > 0 ? +Math.sqrt(totalArea / 1.25).toFixed(2) : null;

  const missingSpecs = [];
  if (doorCount === 0) missingSpecs.push("doors");
  if (windowCount === 0) missingSpecs.push("windows");
  if (wetPoints === 0) missingSpecs.push("wet points / sanitaryware");
  if (lightPoints === 0 && plugPoints === 0) missingSpecs.push("electrical points");
  if (cupboardLm === 0) missingSpecs.push("cupboards");

  return {
    length,
    width,
    floorAreaM2: totalArea || null,
    wallHeight: 2.7,
    doorCount: Math.round(doorCount) || null,
    windowCount: Math.round(windowCount) || null,
    wetPoints: Math.round(wetPoints) || null,
    lightPoints: Math.round(lightPoints) || null,
    plugPoints: Math.round(plugPoints) || null,
    switchPoints: Math.round(switchPoints) || null,
    cupboardLm: cupboardLm > 0 ? +cupboardLm.toFixed(1) : null,
    rooms,
    missingSpecs,
    notes: `Summarised from ${boqItems.length} BOQ line items across ${rooms.length || 1} bill sheet(s).`,
  };
}
