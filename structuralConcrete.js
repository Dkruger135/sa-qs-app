export function calculateStructuralConcrete(structural, room, prices) {
  const {
    includeRingBeam,
    ringBeamWidthMm,
    ringBeamDepthMm,
    columnCount,
    columnSizeMm,
    includeSuspendedSlab,
    suspendedSlabType,
  } = structural;

  const perimeter =
    room.trueExternalPerimeterM != null &&
    Number.isFinite(Number(room.trueExternalPerimeterM))
      ? Math.max(0, Number(room.trueExternalPerimeterM))
      : 2 * (Math.max(0, room.length) + Math.max(0, room.width));
  const footprintArea =
    room.trueFootprintAreaM2 != null &&
    Number.isFinite(Number(room.trueFootprintAreaM2))
      ? Math.max(0, Number(room.trueFootprintAreaM2))
      : Math.max(0, room.length * room.width);
  const storeys = Math.max(1, Math.round(Number(room.storeys) || 1));
  const columnHeight = Math.max(2, room.wallHeight || 2.7) * storeys;

  // 1. Reinforced concrete ring beam around perimeter (+5% site waste)
  const ringBeamM3 = includeRingBeam
    ? +(perimeter * (ringBeamWidthMm / 1000) * (ringBeamDepthMm / 1000) * 1.05).toFixed(2)
    : 0;
  const ringBeamFormworkM2 = includeRingBeam
    ? +(perimeter * (2 * (ringBeamDepthMm / 1000))).toFixed(2)
    : 0;

  // 2. Reinforced concrete columns (+5% site waste)
  const colWidthM = Math.max(0.15, columnSizeMm / 1000);
  const cols = Math.max(0, columnCount);
  const columnsM3 = +(cols * colWidthM * colWidthM * columnHeight * 1.05).toFixed(2);
  const columnFormworkM2 = +(cols * 4 * colWidthM * columnHeight).toFixed(2);

  // 3. Optional suspended first-floor slab (rib-and-block vs. 170mm in-situ RC slab)
  const hasUpperFloorArea =
    room.upperFloorAreaM2 != null &&
    Number.isFinite(Number(room.upperFloorAreaM2));
  const slabAreaM2 = includeSuspendedSlab
    ? +Math.max(
        0,
        hasUpperFloorArea ? Number(room.upperFloorAreaM2) : footprintArea
      ).toFixed(2)
    : 0;
  const isInSitu = suspendedSlabType === "inSitu";
  const toppingDepthM = isInSitu ? 0.17 : 0.06;
  const suspendedConcreteM3 = includeSuspendedSlab
    ? +(slabAreaM2 * toppingDepthM * 1.05).toFixed(2)
    : 0;

  // 25 MPa site-batched concrete equivalent across ring beam, columns, and slab topping
  const totalConcreteM3 = +(ringBeamM3 + columnsM3 + suspendedConcreteM3).toFixed(2);
  const cementBags = Math.ceil(totalConcreteM3 * 7.5);
  const sandM3 = +(totalConcreteM3 * 0.62).toFixed(2);
  const stoneM3 = +(totalConcreteM3 * 0.65).toFixed(2);

  // Approximate reinforcing steel (kg/m3 benchmark: 95 kg/m3 beams/cols, 85 kg/m3 in-situ slab, 25 kg/m3 rib-and-block)
  const steelKg = Math.ceil(
    (ringBeamM3 + columnsM3) * 95 +
      (includeSuspendedSlab ? slabAreaM2 * (isInSitu ? 14 : 4.5) : 0)
  );

  const totalFormworkM2 = +(ringBeamFormworkM2 + columnFormworkM2).toFixed(2);
  const ribAndBlockSupplyCost =
    includeSuspendedSlab && !isInSitu ? slabAreaM2 * prices.ribAndBlockPerM2 : 0;
  const proppingCost = includeSuspendedSlab ? slabAreaM2 * prices.slabProppingPerM2 : 0;

  const materialCost =
    cementBags * prices.cement50kg +
    sandM3 * prices.sandPerM3 +
    stoneM3 * prices.stone19mmPerM3 +
    steelKg * prices.rebarPerKg +
    totalFormworkM2 * prices.structuralFormworkPerM2 +
    ribAndBlockSupplyCost +
    proppingCost;

  const labourCost =
    totalConcreteM3 * prices.structuralConcreteLabourPerM3 +
    steelKg * prices.steelFixingPerKg;

  return {
    ringBeamM3,
    columnsM3,
    slabAreaM2,
    suspendedConcreteM3,
    totalConcreteM3,
    cementBags,
    sandM3,
    stoneM3,
    steelKg,
    totalFormworkM2,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
