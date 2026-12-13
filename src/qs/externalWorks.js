const LANDSCAPING_TIERS = {
  none: { matPerM2: 0, labPerM2: 0, label: "None" },
  waterwise: {
    matPerM2: 260,
    labPerM2: 145,
    label: "Option 1: Waterwise Fynbos & Gravel",
  },
  lawnGarden: {
    matPerM2: 420,
    labPerM2: 210,
    label: "Option 2: Roll-On Lawn, Beds & Drip Irrigation",
  },
  architectural: {
    matPerM2: 790,
    labPerM2: 360,
    label: "Option 3: Full Landscaped Garden, Trees & Auto Irrigation",
  },
};

export function calculateExternalWorks(externalWorks, prices) {
  const {
    pavingAreaM2,
    boundaryWallLengthM,
    boundaryWallType,
    includeDrivewayGate,
    stormwaterRunM,
    poolType = "none",
    poolLengthM = 6,
    poolWidthM = 3,
    poolAvgDepthM = 1.4,
    includePoolCoping = true,
    includePoolHeatPump = false,
    landscapingTier = "none",
    landscapingAreaM2 = 60,
    electricFenceEnabled = false,
    electricFenceLengthM = 0,
    securityCameraCount = 0,
  } = externalWorks;

  const pavingM2 = +Math.max(0, pavingAreaM2).toFixed(1);
  // Standard 50mm bevel/interlock pavers (~50 pavers/m² + 5% cutting waste)
  const paverCount = Math.ceil(pavingM2 * 50 * 1.05);
  const beddingSandM3 = +(pavingM2 * 0.04 * 1.1).toFixed(2);

  const wallM = +Math.max(0, boundaryWallLengthM).toFixed(1);
  const wallRate =
    prices.boundaryWallPerM[boundaryWallType] ??
    prices.boundaryWallPerM.plasteredBrick;
  const boundaryWallCost = wallM * wallRate;
  const gateCost = includeDrivewayGate ? prices.slidingGateMotorSet : 0;
  const stormM = +Math.max(0, stormwaterRunM).toFixed(1);
  const electricFenceM = electricFenceEnabled
    ? +Math.max(0, Number(electricFenceLengthM) || 0).toFixed(1)
    : 0;
  const electricFenceMaterialCost =
    electricFenceM * (prices.electricFenceSupplyPerM ?? 300) +
    (electricFenceM > 0 ? (prices.electricFenceEnergizer ?? 8000) : 0);
  const electricFenceLabourCost =
    electricFenceM * (prices.electricFenceInstallPerM ?? 120);
  const cameraCount = Math.max(0, Math.round(Number(securityCameraCount) || 0));
  const securityCameraMaterialCost =
    cameraCount * (prices.securityCameraEach ?? 2500) +
    (cameraCount > 0 ? (prices.securityRecorder ?? 6500) : 0);
  const securityCameraLabourCost =
    cameraCount * (prices.securityInstallPerCamera ?? 950);

  // Swimming pool (concrete gunite + marbelite vs. pre-moulded fibreglass shell)
  const hasPool = poolType === "concrete" || poolType === "fibreglass";
  const pLen = Math.max(2, Number(poolLengthM) || 6);
  const pWid = Math.max(1.5, Number(poolWidthM) || 3);
  const pDep = Math.max(0.9, Math.min(2.4, Number(poolAvgDepthM) || 1.4));
  const poolAreaM2 = hasPool ? +(pLen * pWid).toFixed(1) : 0;
  const poolPerimeterM = hasPool ? +(2 * (pLen + pWid)).toFixed(1) : 0;
  const poolWettedM2 = hasPool ? +(poolAreaM2 + poolPerimeterM * pDep).toFixed(1) : 0;
  const poolExcavationM3 = hasPool ? +(poolAreaM2 * (pDep + 0.25) * 1.25).toFixed(1) : 0;

  let poolMaterialCost = 0;
  let poolLabourCost = 0;

  if (poolType === "concrete") {
    poolMaterialCost =
      poolWettedM2 * (prices.poolConcreteMaterialPerM2 ?? 2350) +
      (prices.poolConcreteBaseMaterial ?? 18500);
    poolLabourCost =
      poolExcavationM3 * prices.rubbleCartAwayPerM3 +
      poolWettedM2 * (prices.poolConcreteLabourPerM2 ?? 1450);
  } else if (poolType === "fibreglass") {
    poolMaterialCost =
      poolAreaM2 * (prices.poolFibreglassMaterialPerM2 ?? 3650) +
      (prices.poolFibreglassBaseMaterial ?? 28000);
    poolLabourCost =
      poolExcavationM3 * prices.rubbleCartAwayPerM3 +
      (prices.poolFibreglassInstallLabour ?? 22500);
  }

  if (hasPool && includePoolCoping) {
    poolMaterialCost += poolPerimeterM * (prices.poolCopingSupplyPerM ?? 390);
    poolLabourCost += poolPerimeterM * (prices.poolCopingLabourPerM ?? 185);
  }
  if (hasPool && includePoolHeatPump) {
    poolMaterialCost += prices.poolHeatPumpEach ?? 24500;
    poolLabourCost += prices.poolHeatPumpInstall ?? 4800;
  }

  // Landscaping budget (3 options scaled by landscaped garden area in m²)
  const landscape = LANDSCAPING_TIERS[landscapingTier] || LANDSCAPING_TIERS.none;
  const landscapeM2 =
    landscapingTier === "none" ? 0 : +Math.max(0, Number(landscapingAreaM2) || 0).toFixed(1);
  const landscapingMaterialRate =
    prices.landscapingSupplyPerM2?.[landscapingTier] ?? landscape.matPerM2;
  const landscapingLabourRate =
    prices.landscapingInstallPerM2?.[landscapingTier] ?? landscape.labPerM2;
  const landscapingMaterialCost = landscapeM2 * landscapingMaterialRate;
  const landscapingLabourCost = landscapeM2 * landscapingLabourRate;

  const materialCost =
    pavingM2 * prices.pavingSupplyPerM2 +
    beddingSandM3 * prices.sandPerM3 +
    boundaryWallCost +
    gateCost +
    stormM * prices.stormwaterPerM +
    poolMaterialCost +
    landscapingMaterialCost +
    electricFenceMaterialCost +
    securityCameraMaterialCost;

  const labourCost =
    pavingM2 * prices.pavingLabourPerM2 +
    poolLabourCost +
    landscapingLabourCost +
    electricFenceLabourCost +
    securityCameraLabourCost;

  return {
    pavingM2,
    paverCount,
    beddingSandM3,
    wallM,
    stormM,
    poolType,
    poolAreaM2,
    poolPerimeterM,
    poolExcavationM3,
    poolCost: poolMaterialCost + poolLabourCost,
    boundaryWallCost,
    gateCost,
    landscapingTier,
    landscapingLabel: landscape.label,
    landscapingAreaM2: landscapeM2,
    landscapingCost: landscapingMaterialCost + landscapingLabourCost,
    electricFenceEnabled: electricFenceM > 0,
    electricFenceLengthM: electricFenceM,
    electricFenceCost: electricFenceMaterialCost + electricFenceLabourCost,
    securityCameraCount: cameraCount,
    securityCameraCost: securityCameraMaterialCost + securityCameraLabourCost,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
