export function calculatePlumbing(plumbing, prices) {
  const {
    wetPoints = 0,
    bathroomDrainPoints = 0,
    kitchenWetPoints = 0,
    kitchenDrainPoints = 0,
    supplyRunM = 0,
    drainRunM = 0,
    geyserType = "electric",
    includeMunicipalConnection = true,
  } = plumbing;

  const bathWetPts = Math.max(0, Number(wetPoints) || 0);
  const bathDrainPts = Math.max(0, Number(bathroomDrainPoints) || 0);
  const kitchWetPts = Math.max(0, Number(kitchenWetPoints) || 0);
  const kitchDrainPts = Math.max(0, Number(kitchenDrainPoints) || 0);
  const totalWetPoints = bathWetPts + kitchWetPts;
  const totalDrainPoints = bathDrainPts + kitchDrainPts;

  const supplyM = +(Math.max(0, Number(supplyRunM) || 0) * 1.1).toFixed(1);
  const drainM = +(Math.max(0, Number(drainRunM) || 0) * 1.1).toFixed(1);

  // 110mm soil pipes (6m lengths) and 50mm waste pipes (6m lengths)
  const soilPipes6m = drainM > 0 ? Math.ceil(drainM / 6) : 0;
  const wasteRuns = totalDrainPoints;
  const wastePipes6m = wasteRuns > 0 ? Math.ceil((wasteRuns * 2.5) / 6) : 0;

  // Gulley traps & inspection eyes
  const gulleyCount = wasteRuns > 0 ? Math.max(1, Math.ceil(wasteRuns / 3)) : 0;
  const inspectionEyes = drainM > 0 ? Math.max(1, Math.ceil(drainM / 8)) : 0;

  const geyserCost =
    geyserType === "none"
      ? 0
      : prices.geyserByType[geyserType] ?? prices.geyserByType.electric;
  const municipalCost = includeMunicipalConnection ? prices.municipalWaterConn : 0;

  const materialCost =
    supplyM * prices.pexSupplyPerM +
    soilPipes6m * prices.pvc110Pipe6m +
    wastePipes6m * prices.pvc50Pipe6m +
    gulleyCount * prices.gulleyTrapEach +
    inspectionEyes * prices.inspectionEyeEach +
    totalDrainPoints * (prices.plumbingDrainPointMaterial ?? 290) +
    geyserCost +
    municipalCost;

  const labourCost =
    totalWetPoints * prices.plumbingPointLabour +
    totalDrainPoints * (prices.plumbingDrainPointLabour ?? 650) +
    (geyserType === "none" ? 0 : prices.geyserInstallLabour);

  return {
    wetPoints: totalWetPoints,
    bathWetPts,
    bathDrainPts,
    kitchWetPts,
    kitchDrainPts,
    totalDrainPoints,
    supplyM,
    soilPipes6m,
    wastePipes6m,
    gulleyCount,
    inspectionEyes,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
