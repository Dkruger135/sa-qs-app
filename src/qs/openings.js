export const STANDARD_WINDOWS = [
  { id: "std-600x600", label: "600 × 600 mm (Bathroom / WC)", widthM: 0.6, heightM: 0.6 },
  { id: "std-900x900", label: "900 × 900 mm (Small / Pantry)", widthM: 0.9, heightM: 0.9 },
  { id: "std-1200x1200", label: "1200 × 1200 mm (Standard Room)", widthM: 1.2, heightM: 1.2 },
  { id: "std-1500x1200", label: "1500 × 1200 mm (Bedroom)", widthM: 1.5, heightM: 1.2 },
  { id: "std-1800x1200", label: "1800 × 1200 mm (Living / Lounge)", widthM: 1.8, heightM: 1.2 },
  { id: "std-2400x1500", label: "2400 × 1500 mm (Picture / Patio)", widthM: 2.4, heightM: 1.5 },
];

export function getWindowSchedule(openings) {
  if (Array.isArray(openings.windowSchedule) && openings.windowSchedule.length > 0) {
    return openings.windowSchedule;
  }
  const qty = Math.max(0, Number(openings.windowCount) || 0);
  if (qty === 0) return [];
  const w = Math.max(0.3, Number(openings.windowWidthM) || 1.2);
  const h = Math.max(0.3, Number(openings.windowHeightM) || 1.2);
  return [
    {
      id: "win-default",
      label: `${Math.round(w * 1000)} × ${Math.round(h * 1000)} mm`,
      widthM: w,
      heightM: h,
      qty,
      type: openings.windowType || "aluminium",
    },
  ];
}

export function calculateOpenings(openings, prices) {
  const internalDoorCount = Math.max(
    0,
    openings.internalDoorCount !== undefined
      ? Number(openings.internalDoorCount) || 0
      : 0
  );
  const externalDoorCount = Math.max(
    0,
    openings.externalDoorCount !== undefined
      ? Number(openings.externalDoorCount) || 0
      : Number(openings.doorCount) || 0
  );
  const doorCount = internalDoorCount + externalDoorCount;

  const doorWidthM = Math.max(0.6, Number(openings.doorWidthM) || 0.9);
  const doorHeightM = Math.max(1.8, Number(openings.doorHeightM) || 2.1);

  const schedule = getWindowSchedule(openings);
  let windowCount = 0;
  let windowAreaM2 = 0;
  let windowLintelM = 0;
  let totalSillM = 0;
  let windowMaterialCost = 0;

  for (const row of schedule) {
    const qty = Math.max(0, Math.round(Number(row.qty) || 0));
    const w = Math.max(0.2, Number(row.widthM) || 0.6);
    const h = Math.max(0.2, Number(row.heightM) || 0.6);
    const area = qty * w * h;
    const rate =
      prices.windowM2ByType[row.type] ??
      prices.windowM2ByType[openings.windowType] ??
      prices.windowM2ByType.aluminium;

    windowCount += qty;
    windowAreaM2 += area;
    windowLintelM += qty * (w + 0.4);
    totalSillM += qty * w * 2;
    windowMaterialCost += area * rate;
  }

  windowAreaM2 = +windowAreaM2.toFixed(2);
  windowLintelM = +windowLintelM.toFixed(2);
  totalSillM = +totalSillM.toFixed(2);

  const internalDoorAreaM2 = +(internalDoorCount * doorWidthM * doorHeightM).toFixed(2);
  const externalDoorAreaM2 = +(externalDoorCount * doorWidthM * doorHeightM).toFixed(2);
  const doorAreaM2 = +(internalDoorAreaM2 + externalDoorAreaM2).toFixed(2);
  // Only external doors and windows deduct from external 220mm brickwork
  const totalOpeningAreaM2 = +(externalDoorAreaM2 + windowAreaM2).toFixed(2);

  const doorLintelM = +(doorCount * (doorWidthM + 0.4)).toFixed(2);
  const totalDoorWidthM = +(doorCount * doorWidthM).toFixed(2);
  const totalLintelM = +(doorLintelM + windowLintelM).toFixed(2);
  const dpcTrayM = +(externalDoorCount * (doorWidthM + 0.4) + windowLintelM).toFixed(2);

  const internalDoorType = openings.internalDoorType || "hollowCore";
  const externalDoorType = openings.externalDoorType || openings.doorType || "timber";
  const internalDoorRate =
    prices.doorUnitByType[internalDoorType] ?? prices.doorUnitByType.hollowCore;
  const externalDoorRate =
    prices.doorUnitByType[externalDoorType] ?? prices.doorUnitByType.timber;

  const materialCost =
    internalDoorCount * internalDoorRate +
    externalDoorCount * externalDoorRate +
    windowMaterialCost +
    totalLintelM * prices.lintelPerM +
    totalSillM * prices.windowSillPerM +
    dpcTrayM * prices.cavityTrayPerM;

  const labourCost =
    doorCount * prices.doorFitLabour +
    windowCount * prices.windowFitLabour;

  return {
    internalDoorCount,
    externalDoorCount,
    doorCount,
    windowCount,
    windowSchedule: schedule,
    doorAreaM2,
    internalDoorAreaM2,
    totalDoorWidthM,
    windowAreaM2,
    totalOpeningAreaM2,
    totalLintelM,
    totalSillM,
    dpcTrayM,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
