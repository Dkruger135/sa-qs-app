export function calculateCeilings(finishes, room, prices) {
  const footprintArea = Math.max(0, room.length * room.width);
  const hasGrossFloorArea =
    room.trueFloorAreaM2 != null &&
    Number.isFinite(Number(room.trueFloorAreaM2));
  const areaM2 = +(
    hasGrossFloorArea ? Math.max(0, Number(room.trueFloorAreaM2)) : footprintArea
  ).toFixed(1);
  const perimeterM =
    room.trueExternalPerimeterM != null &&
    Number.isFinite(Number(room.trueExternalPerimeterM))
      ? Math.max(0, Number(room.trueExternalPerimeterM))
      : Math.max(0, 2 * (room.length + room.width));
  const storeys = Math.max(1, Math.round(Number(room.storeys) || 1));
  const cornicePerimeterM =
    perimeterM * storeys + Math.max(0, Number(room.internalWallLengthM) || 0) * 2;

  // Standard 6.4mm gypsum board: 1.2m x 3.0m = 3.6 m² (+10% cutting waste)
  const boards = Math.ceil((areaM2 * 1.1) / 3.6);
  // Brandering (38x38mm @ 400mm centres)
  const branderingM = +(areaM2 * 2.75).toFixed(1);
  // Cornice (3.0m lengths + 10% mitre waste)
  const corniceLengths = Math.ceil((cornicePerimeterM * 1.1) / 3);
  // 135mm glasswool insulation rolls (~12 m² per roll)
  const insulationRolls = finishes.includeCeilingInsulation ? Math.ceil(areaM2 / 12) : 0;

  const materialCost =
    boards * prices.ceilingBoardEach +
    branderingM * prices.branderingPerM +
    corniceLengths * prices.cornice3mEach +
    insulationRolls * prices.insulationRoll12m2;

  const labourCost = areaM2 * prices.ceilingLabourPerM2;

  return {
    areaM2,
    boards,
    branderingM,
    corniceLengths,
    insulationRolls,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
