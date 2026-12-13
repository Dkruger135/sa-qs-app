export function calculateRoofing(roof, room, prices, shapeWasteFactor = 1) {
  const {
    roofStyle,
    coveringType,
    pitchDeg,
    overhangM,
    trussSpacingMm,
    includeUnderlay,
    includeGutters,
  } = roof;

  const length = Math.max(0, room.length);
  const width = Math.max(0, room.width);
  const overhang = Math.max(0, overhangM);

  // Plan footprint including eaves overhang on all sides
  const planLength = +(length + overhang * 2).toFixed(2);
  const planWidth = +(width + overhang * 2).toFixed(2);
  const planAreaM2 = +(planLength * planWidth).toFixed(2);

  // Pitch slope factor: 1 / cos(pitchDeg)
  const rad = (Math.max(3, Math.min(50, pitchDeg)) * Math.PI) / 180;
  const slopeFactor = +(1 / Math.cos(rad)).toFixed(3);

  // Hip roofs add ~5% cutting/waste over gable or mono-pitch roofs
  const styleWaste = roofStyle === "hip" ? 1.12 : 1.07;
  const shapeFactor = Math.max(1, Number(shapeWasteFactor) || 1);
  const roofAreaM2 = +(planAreaM2 * slopeFactor * styleWaste * shapeFactor).toFixed(1);

  // Engineered timber trusses spanning the shorter building dimension
  const spacingM = Math.max(0.6, trussSpacingMm / 1000);
  const trussCount =
    planLength > 0 && planWidth > 0 ? Math.ceil(planLength / spacingM) + 1 : 0;

  // Hurricane clips (2 per truss) and hoop-iron strapping (30m rolls)
  const hurricaneClips = trussCount * 2;
  const hoopIronRolls =
    trussCount > 0 ? Math.ceil((trussCount * 3.5) / 30) : 0;

  // Battens (tiles @ 0.32m spacing) vs. purlins (sheeted roofs @ 1.2m spacing)
  const isTile = coveringType === "concreteTile";
  const battenSpacingM = isTile ? 0.32 : 1.2;
  const totalRafterRunM = planWidth * slopeFactor;
  const battenLines = Math.ceil(totalRafterRunM / battenSpacingM) + 1;
  const battenPurlinM = +(battenLines * planLength * 1.05 * shapeFactor).toFixed(1);

  // Reflective foil underlay (standard 1.25m x 40m = 50 m² roll)
  const underlayRolls = includeUnderlay ? Math.ceil((roofAreaM2 * 1.1) / 50) : 0;

  // Ridge / hip capping linear metres
  const ridgeM =
    roofStyle === "mono"
      ? 0
      : roofStyle === "hip"
        ? +(planLength + planWidth * 1.4).toFixed(1)
        : planLength;

  // Fascias (along eaves) and bargeboards (along gable slopes)
  const fasciaM =
    roofStyle === "hip"
      ? +(2 * (planLength + planWidth)).toFixed(1)
      : +(planLength * 2).toFixed(1);
  const bargeboardM =
    roofStyle === "hip" ? 0 : +(totalRafterRunM * 2).toFixed(1);

  // Gutters (along eaves) and downpipes (1 per ~10m of gutter, 3m drop each)
  const gutterM = includeGutters ? fasciaM : 0;
  const downpipeCount = includeGutters ? Math.max(2, Math.ceil(gutterM / 10)) : 0;

  const coveringRate =
    prices.roofCoveringPerM2[coveringType] ?? prices.roofPerM2[coveringType] ?? 580;
  const timberRate = isTile ? prices.battenPerM : prices.purlinPerM;

  const materialCost =
    planAreaM2 * prices.trussSupplyPerPlanM2 +
    hurricaneClips * prices.hurricaneClipEach +
    hoopIronRolls * prices.hoopIronRoll30m +
    battenPurlinM * timberRate +
    underlayRolls * prices.underlayRoll50m +
    roofAreaM2 * coveringRate +
    ridgeM * prices.ridgeCapPerM +
    fasciaM * prices.fasciaPerM +
    bargeboardM * prices.bargeboardPerM +
    gutterM * prices.gutterPerM +
    downpipeCount * prices.downpipeEach;

  const labourCost = roofAreaM2 * prices.roofErectionLabourPerM2;

  return {
    roofStyle,
    coveringType,
    planAreaM2,
    slopeFactor,
    roofAreaM2,
    trussCount,
    hurricaneClips,
    hoopIronRolls,
    battenPurlinM,
    isTile,
    underlayRolls,
    ridgeM,
    fasciaM,
    bargeboardM,
    gutterM,
    downpipeCount,
    materialCost,
    labourCost,
    cost: materialCost + labourCost,
    totalCost: materialCost + labourCost,
  };
}
