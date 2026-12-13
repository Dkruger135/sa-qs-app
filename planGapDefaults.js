export function fillMissingPlanDefaults(raw = {}) {
  const rooms = Array.isArray(raw.rooms) ? raw.rooms : [];
  const roomAreaSum = rooms.reduce(
    (sum, r) => sum + (Number(r.areaM2) || (Number(r.length) || 0) * (Number(r.width) || 0)),
    0
  );
  const floorAreaM2 = Math.max(
    35,
    +(
      Number(raw.floorAreaM2) ||
      (Number(raw.length) > 0 && Number(raw.width) > 0
        ? Number(raw.length) * Number(raw.width)
        : roomAreaSum || 120)
    ).toFixed(1)
  );

  const length =
    Number(raw.length) > 0 ? +Number(raw.length).toFixed(2) : +Math.sqrt(floorAreaM2 * 1.25).toFixed(2);
  const width =
    Number(raw.width) > 0 ? +Number(raw.width).toFixed(2) : +Math.sqrt(floorAreaM2 / 1.25).toFixed(2);
  const wallHeight = Number(raw.wallHeight) > 0 ? +Number(raw.wallHeight).toFixed(2) : 2.7;
  const perimeterM = +(2 * (length + width)).toFixed(1);

  const bedCount = Math.max(
    1,
    rooms.filter((r) => r.type === "bedroom").length || Math.round(floorAreaM2 / 42)
  );
  const bathCount = Math.max(
    1,
    rooms.filter((r) => r.type === "bathroom").length || Math.max(1, Math.round(bedCount * 0.65))
  );

  const suggested = [];
  const pick = (val, fallback, label) => {
    if (Number(val) > 0) return Number(val);
    suggested.push(`${label} (${fallback})`);
    return fallback;
  };

  const doorCount = Math.round(pick(raw.doorCount, bedCount + bathCount + 3, "Doors"));
  const windowCount = Math.round(pick(raw.windowCount, bedCount + bathCount + 3, "Windows"));
  const wetPoints = Math.round(pick(raw.wetPoints, bathCount * 3 + 2, "Plumbing wet points"));
  const lightPoints = Math.round(
    pick(raw.lightPoints, Math.max(6, Math.round(floorAreaM2 / 11)), "Lighting points")
  );
  const plugPoints = Math.round(
    pick(raw.plugPoints, Math.max(8, Math.round(floorAreaM2 / 9)), "Plug points")
  );
  const switchPoints = Math.round(
    pick(raw.switchPoints, Math.max(5, Math.round(lightPoints * 0.65)), "Light switches")
  );
  const cupboardLm = +pick(raw.cupboardLm, +(bedCount * 2.1 + 3.6).toFixed(1), "Cupboards (m)").toFixed(1);

  const foundationTrenchM = +(perimeterM * 1.35).toFixed(1);
  const foundationConcreteM3 = +(foundationTrenchM * 0.6 * 0.25).toFixed(2);
  const surfaceBedM3 = +(floorAreaM2 * 0.1).toFixed(2);

  suggested.push(
    `Strip foundations (${foundationTrenchM} m trench, ${foundationConcreteM3} m³ 25 MPa concrete)`,
    `250-micron DPM & ${surfaceBedM3} m³ surface bed`,
    "DB board, earth leakage & SANS 10142-1 CoC"
  );

  return {
    ...raw,
    length,
    width,
    floorAreaM2,
    wallHeight,
    doorCount,
    windowCount,
    wetPoints,
    lightPoints,
    plugPoints,
    switchPoints,
    cupboardLm,
    foundationTrenchM,
    foundationConcreteM3,
    surfaceBedM3,
    rooms,
    suggestedDefaults: suggested,
    missingSpecs: suggested,
  };
}
