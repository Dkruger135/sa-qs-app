export function calculateElectrical(electrical, prices) {
  const {
    plugPoints,
    lightPoints,
    stoveGeyserCircuits,
    includeDbBoard,
    includeCoc,
  } = electrical;

  const plugs = Math.max(0, plugPoints);
  const lights = Math.max(0, lightPoints);
  const heavy = Math.max(0, stoveGeyserCircuits);
  const totalPoints = plugs + lights + heavy;

  // Conduit (20mm PVC, 4m lengths) and twin-and-earth cable allowances (+10% waste)
  const conduitM = +(totalPoints * 6.5 * 1.1).toFixed(1);
  const conduitLengths4m = conduitM > 0 ? Math.ceil(conduitM / 4) : 0;
  const cableM = +((plugs * 8 + lights * 7 + heavy * 14) * 1.1).toFixed(1);

  const dbCost = includeDbBoard ? prices.dbBoardComplete : 0;
  const cocCost = includeCoc ? prices.electricalCoc : 0;

  const materialCost =
    conduitLengths4m * prices.conduit20mm4m +
    cableM * prices.cablePerM +
    dbCost +
    cocCost;

  const labourCost =
    (plugs + lights) * prices.electricalPointLabour +
    heavy * prices.heavyCircuitLabour;

  return {
    totalPoints,
    conduitLengths4m,
    cableM,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
