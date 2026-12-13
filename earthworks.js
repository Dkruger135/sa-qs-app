export function calculateEarthworks(earthworks, prices, foundationWallType = "double") {
  const {
    trenchLength,
    trenchWidth,
    minDepth,
    footingThickness,
    slopePercent,
    maxStepHeight,
    bulkingFactor,
    soilType,
  } = earthworks;

  const length = Math.max(0, trenchLength);
  const width = Math.max(0.3, trenchWidth);
  const baseDepth = Math.max(0.3, minDepth);
  const thickness = Math.max(0.15, footingThickness);
  const stepMax = Math.max(0.15, maxStepHeight);

  // Total vertical fall across the sloped trench run (in metres)
  const totalRise = +(length * (Math.max(0, slopePercent) / 100)).toFixed(2);

  // Number of discrete foundation steps needed to follow the slope
  const stepCount = totalRise > 0 ? Math.ceil(totalRise / stepMax) : 0;
  const actualStepHeight = stepCount > 0 ? +(totalRise / stepCount).toFixed(3) : 0;

  // Average trench depth keeping minimum cover below natural ground level
  const averageDepth = +(baseDepth + (stepCount * actualStepHeight) / 2).toFixed(2);
  const maxDepth = +(baseDepth + totalRise).toFixed(2);

  // Neat in-situ excavation volume and bulked cart-away volume
  const bulking = Math.max(0, Number(bulkingFactor) || 0);
  const neatExcavationM3 = +(length * width * averageDepth).toFixed(2);
  const bulkedExcavationM3 = +(neatExcavationM3 * (1 + bulking / 100)).toFixed(2);

  // Engineering step overlap: minimum 300 mm or footing thickness per step
  const overlapPerStep = Math.max(0.3, thickness);
  const totalStepOverlapLength = +(stepCount * overlapPerStep).toFixed(2);
  const effectiveFootingLength = +(length + totalStepOverlapLength).toFixed(2);

  // Strip footing concrete volume (includes 5% site waste allowance)
  const footingStructureM3 = +(effectiveFootingLength * width * thickness).toFixed(2);
  const footingConcreteM3 = +(footingStructureM3 * 1.05).toFixed(2);

  // Site-batched 20 MPa concrete quantities per m3
  const cementBags = Math.ceil(footingConcreteM3 * 6.5);
  const sandM3 = +(footingConcreteM3 * 0.65).toFixed(2);
  const stoneM3 = +(footingConcreteM3 * 0.65).toFixed(2);

  // Waste concrete is ordered but does not occupy excavation volume.
  const stemWallHeight = Math.max(0, averageDepth - thickness);
  const wallThicknessM = foundationWallType === "single" ? 0.11 : 0.22;
  const buriedStemWallM3 = length * wallThicknessM * stemWallHeight;
  const backfillNeatM3 = +Math.max(
    0,
    neatExcavationM3 - footingStructureM3 - buriedStemWallM3
  ).toFixed(2);
  const cartAwayM3 = +(
    Math.max(0, neatExcavationM3 - backfillNeatM3) *
    (1 + bulking / 100)
  ).toFixed(2);

  // Excavation labour output (m3 per labourer per day by soil hardness)
  const m3PerDayBySoil = {
    soft: 2.5,
    medium: 1.6,
    hard: 0.9,
  };
  const outputRate = m3PerDayBySoil[soilType] || 1.6;
  const excavationLabourDays =
    neatExcavationM3 > 0 ? Math.max(1, Math.ceil(neatExcavationM3 / outputRate)) : 0;

  const materialCost =
    cementBags * prices.cement50kg +
    sandM3 * prices.sandPerM3 +
    stoneM3 * prices.stone19mmPerM3;

  const labourCost = excavationLabourDays * prices.labourerDay;
  const cartAwayCost = cartAwayM3 * prices.rubbleCartAwayPerM3;

  return {
    totalRise,
    stepCount,
    actualStepHeight,
    averageDepth,
    maxDepth,
    neatExcavationM3,
    bulkedExcavationM3,
    overlapPerStep,
    effectiveFootingLength,
    footingStructureM3,
    footingConcreteM3,
    cementBags,
    sandM3,
    stoneM3,
    backfillNeatM3,
    cartAwayM3,
    excavationLabourDays,
    materialCost,
    labourCost,
    cartAwayCost,
    totalCost: materialCost + labourCost + cartAwayCost,
  };
}
