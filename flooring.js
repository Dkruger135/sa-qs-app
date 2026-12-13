export function calculateFlooring(room, prices, openingsSummary = {}) {
  const floorFinish = room.floorFinish || "porcelain";
  const footprintArea = Math.max(0, room.length * room.width);
  const hasGrossFloorArea =
    room.trueFloorAreaM2 != null &&
    Number.isFinite(Number(room.trueFloorAreaM2));
  const floorArea = +(
    hasGrossFloorArea ? Math.max(0, Number(room.trueFloorAreaM2)) : footprintArea
  ).toFixed(2);
  const perimeterM =
    room.trueExternalPerimeterM != null &&
    Number.isFinite(Number(room.trueExternalPerimeterM))
      ? Math.max(0, Number(room.trueExternalPerimeterM))
      : Math.max(0, 2 * (room.length + room.width));
  const storeys = Math.max(1, Math.round(Number(room.storeys) || 1));

  const isTiled = floorFinish === "ceramic" || floorFinish === "porcelain";
  const wasteFactor =
    isTiled ? 1.1 : floorFinish === "vinyl" ? 1.05 : 1;
  const tiledArea = +(floorArea * wasteFactor).toFixed(1);
  const adhesiveBags = isTiled ? Math.ceil(tiledArea / 4.5) : 0;
  const groutKg = isTiled ? Math.ceil(tiledArea / 3) : 0;
  const screedThicknessMm = Math.max(0, Number(room.screedThicknessMm ?? 25) || 0);
  const screedBags =
    screedThicknessMm > 0
      ? Math.ceil((floorArea * (screedThicknessMm / 1000)) / 0.02)
      : 0;
  const roomPerimeterM =
    perimeterM * storeys +
    Math.max(0, Number(room.internalWallLengthM) || 0) * 2 -
    Math.max(0, Number(openingsSummary.totalDoorWidthM) || 0);
  const skirtingM = +(Math.max(0, roomPerimeterM) * 1.05).toFixed(1);

  const materialCost =
    tiledArea * prices.flooringPerM2[floorFinish] +
    adhesiveBags * prices.tileAdhesive20kg +
    groutKg * prices.groutPerKg +
    screedBags * prices.screedBag40kg +
    skirtingM * prices.skirtingPerM;

  const labourCost = floorArea * prices.flooringLabourPerM2;
  const cost = materialCost + labourCost;

  return {
    floorArea,
    tiledArea,
    wastePercent: (wasteFactor - 1) * 100,
    screedThicknessMm,
    adhesiveBags,
    groutKg,
    screedBags,
    skirtingM,
    materialCost,
    labourCost,
    cost,
    totalCost: cost,
  };
}
