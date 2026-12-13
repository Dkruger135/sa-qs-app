export function calculateWetWorks(room, openingsSummary, prices) {
  const height = Math.max(2, room.wallHeight);
  const perimeterM =
    room.trueExternalPerimeterM != null &&
    Number.isFinite(Number(room.trueExternalPerimeterM))
      ? Math.max(0, Number(room.trueExternalPerimeterM))
      : Math.max(0, 2 * (room.length + room.width));
  const storeys = Math.max(1, Math.round(Number(room.storeys) || 1));
  const externalGrossM2 = +(perimeterM * height * storeys).toFixed(2);
  const internalGrossM2 = +(Math.max(0, room.internalWallLengthM || 0) * height).toFixed(2);
  const internalNetM2 = +Math.max(
    0,
    internalGrossM2 - (openingsSummary?.internalDoorAreaM2 || 0)
  ).toFixed(2);

  // Deduct door and window openings from external gross wall area
  const deductionM2 = openingsSummary?.totalOpeningAreaM2 || 0;
  const externalNetM2 = +Math.max(0, externalGrossM2 - deductionM2).toFixed(2);

  // 220mm double-skin external (~110 bricks/m²) + 110mm single-skin internal (~55 bricks/m²) incl. 5% waste
  const externalBricks = Math.ceil(externalNetM2 * 110);
  const internalBricks = Math.ceil(internalNetM2 * 55);
  const bricksNeeded = externalBricks + internalBricks;

  const mortarM3 = +(externalNetM2 * 0.045 + internalNetM2 * 0.02).toFixed(2);
  const cementBags = Math.ceil(mortarM3 * 6.5);
  const sandM3 = +(mortarM3 * 1.15).toFixed(2);

  // Brickforce every 4 courses (75mm per course, 20m rolls)
  const totalCourses = Math.ceil(height / 0.075);
  const reinforcedCourses = Math.floor(totalCourses / 4);
  const totalWallLengthM = perimeterM * storeys + (room.internalWallLengthM || 0);
  const brickforceRolls = Math.ceil((reinforcedCourses * totalWallLengthM) / 20);

  // Butterfly wall ties for 220mm external cavity walls (~2.5 ties per m²)
  const wallTies = Math.ceil(externalNetM2 * 2.5);

  const masonDays =
    bricksNeeded > 0 ? Math.max(1, Math.ceil(bricksNeeded / 450)) : 0;

  const materialCost =
    bricksNeeded * prices.stockBrick +
    cementBags * prices.cement50kg +
    sandM3 * prices.sandPerM3 +
    brickforceRolls * prices.brickforceRoll20m +
    wallTies * prices.wallTieEach;

  const labourCost = masonDays * (prices.bricklayerDay + prices.labourerDay);

  return {
    externalNetM2,
    internalGrossM2,
    internalNetM2,
    deductionM2,
    bricksNeeded,
    cementBags,
    sandM3,
    brickforceRolls,
    wallTies,
    masonDays,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
