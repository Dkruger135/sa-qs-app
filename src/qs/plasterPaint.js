const INTERIOR_PAINT_FACTOR = {
  pva: 1,
  washableSheen: 1.35,
};

const EXTERIOR_PAINT_FACTOR = {
  acrylic: 1,
  elastomeric: 1.4,
};

const EXTERNAL_PLASTER_PROFILES = {
  smooth: { sandPerM2: 0.018, m2PerCementBag: 7.5, labourFactor: 1, paintable: true },
  bagged: { sandPerM2: 0.008, m2PerCementBag: 14, labourFactor: 0.65, paintable: true },
  textured: { sandPerM2: 0.022, m2PerCementBag: 6.2, labourFactor: 1.35, paintable: true },
  facebrick: { sandPerM2: 0, m2PerCementBag: 0, labourFactor: 0, paintable: false },
};

export function calculatePlasterPaint(finishes, wetWorks, prices) {
  const internalWallM2 = +(
    wetWorks.externalNetM2 +
    (wetWorks.internalNetM2 ?? wetWorks.internalGrossM2) * 2
  ).toFixed(1);
  const externalWallM2 = +wetWorks.externalNetM2.toFixed(1);

  const extStyle = finishes.externalPlasterType || "smooth";
  const extProfile = EXTERNAL_PLASTER_PROFILES[extStyle] || EXTERNAL_PLASTER_PROFILES.smooth;

  // Internal 15mm cement plaster
  const internalCementBags = Math.ceil(internalWallM2 / 7.5);
  const internalSandM3 = +(internalWallM2 * 0.018 * 1.1).toFixed(2);
  const skimBags = finishes.includeSkimCoat ? Math.ceil(internalWallM2 / 12) : 0;

  // External plaster by finish type
  const externalCementBags =
    extProfile.m2PerCementBag > 0 ? Math.ceil(externalWallM2 / extProfile.m2PerCementBag) : 0;
  const externalSandM3 = +(externalWallM2 * extProfile.sandPerM2 * 1.1).toFixed(2);

  const plasterCementBags = internalCementBags + externalCementBags;
  const plasterSandM3 = +(internalSandM3 + externalSandM3).toFixed(2);
  const totalPlasterM2 = +(
    internalWallM2 + (extStyle === "facebrick" ? 0 : externalWallM2)
  ).toFixed(1);

  // Paint (skip exterior paint when facebrick is chosen)
  const paintableExtM2 = extProfile.paintable ? externalWallM2 : 0;
  const primerLitres = Math.ceil((internalWallM2 + paintableExtM2) / 10);
  const interiorPaintLitres = Math.ceil(internalWallM2 / 4.5);
  const exteriorPaintLitres = Math.ceil(paintableExtM2 / 4.5);

  const intRate =
    prices.interiorPaintPerLitre *
    (INTERIOR_PAINT_FACTOR[finishes.interiorPaintTier] ?? 1);
  const extRate =
    prices.exteriorPaintPerLitre *
    (EXTERIOR_PAINT_FACTOR[finishes.exteriorPaintTier] ?? 1);

  const wetAreaM2 = Math.max(0, finishes.wetAreaWaterproofM2 || 0);

  const internalMaterialCost =
    internalCementBags * prices.cement50kg +
    internalSandM3 * prices.sandPerM3 +
    skimBags * prices.skimBag25kg +
    Math.ceil(internalWallM2 / 10) * prices.primerPerLitre +
    interiorPaintLitres * intRate +
    wetAreaM2 * prices.waterproofingPerM2;

  const externalMaterialCost =
    externalCementBags * prices.cement50kg +
    externalSandM3 * prices.sandPerM3 +
    (paintableExtM2 > 0
      ? Math.ceil(paintableExtM2 / 10) * prices.primerPerLitre +
        exteriorPaintLitres * extRate
      : 0);

  const internalLabourCost =
    internalWallM2 * prices.plasterLabourPerM2 +
    internalWallM2 * prices.paintLabourPerM2;

  const externalLabourCost =
    externalWallM2 * prices.plasterLabourPerM2 * extProfile.labourFactor +
    paintableExtM2 * prices.paintLabourPerM2;

  const materialCost = internalMaterialCost + externalMaterialCost;
  const labourCost = internalLabourCost + externalLabourCost;

  return {
    internalWallM2,
    externalWallM2,
    externalPlasterType: extStyle,
    totalPlasterM2,
    internalCementBags,
    externalCementBags,
    plasterCementBags,
    plasterSandM3,
    skimBags,
    primerLitres,
    interiorPaintLitres,
    exteriorPaintLitres,
    internalMaterialCost,
    externalMaterialCost,
    internalLabourCost,
    externalLabourCost,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
