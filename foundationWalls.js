export function calculateFoundationWalls(foundationWalls, earthworks, prices) {
  const {
    wallType,
    plinthHeightAboveGround,
    brickforceEveryCourses,
    fillCavity,
  } = foundationWalls;

  const length = Math.max(0, earthworks.trenchLength);

  // Height from top of concrete strip footing up to finished floor level (FFL)
  const buriedStemHeight = Math.max(0, earthworks.averageDepth - earthworks.footingThickness);
  const totalSubstructureHeight = +(buriedStemHeight + Math.max(0, plinthHeightAboveGround)).toFixed(2);
  const wallArea = +(length * totalSubstructureHeight).toFixed(2);

  // Standard SA brick counts & mortar allowances (includes ~5% breakage/waste)
  const isDouble = wallType === "double";
  const bricksPerM2 = isDouble ? 110 : 55;
  const mortarM3PerM2 = isDouble ? 0.045 : 0.02;

  const bricksNeeded = Math.ceil(wallArea * bricksPerM2);
  const mortarM3 = +(wallArea * mortarM3PerM2).toFixed(2);
  const cementBags = Math.ceil(mortarM3 * 6.5);
  const sandM3 = +(mortarM3 * 1.15).toFixed(2);

  // Brickforce rolls (20 m standard roll) placed every N courses (75 mm per course)
  const courseHeight = 0.075;
  const totalCourses = Math.ceil(totalSubstructureHeight / courseHeight);
  const reinforcedCourses = Math.floor(totalCourses / Math.max(1, brickforceEveryCourses));
  const brickforceRolls = Math.ceil((reinforcedCourses * length) / 20);

  // Optional weak concrete infill in 220 mm substructure cavity (approx 50 mm cavity)
  const cavityConcreteM3 = isDouble && fillCavity ? +(wallArea * 0.05).toFixed(2) : 0;
  const cavityCementBags = Math.ceil(cavityConcreteM3 * 5.5);
  const cavitySandM3 = +(cavityConcreteM3 * 0.65).toFixed(2);
  const cavityStoneM3 = +(cavityConcreteM3 * 0.65).toFixed(2);

  // DPC strip laid along top of substructure wall before superstructure brickwork (30 m roll)
  const dpcRolls = Math.ceil(length / 30);

  const masonDays =
    bricksNeeded > 0 ? Math.max(1, Math.ceil(bricksNeeded / 450)) : 0;

  const materialCost =
    bricksNeeded * prices.stockBrick +
    (cementBags + cavityCementBags) * prices.cement50kg +
    (sandM3 + cavitySandM3) * prices.sandPerM3 +
    cavityStoneM3 * prices.stone19mmPerM3 +
    brickforceRolls * prices.brickforceRoll20m +
    dpcRolls * prices.dpcRoll30m;

  const labourCost = masonDays * (prices.bricklayerDay + prices.labourerDay);

  return {
    totalSubstructureHeight,
    wallArea,
    bricksNeeded,
    cementBags: cementBags + cavityCementBags,
    sandM3: +(sandM3 + cavitySandM3).toFixed(2),
    cavityStoneM3,
    brickforceRolls,
    dpcRolls,
    masonDays,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
