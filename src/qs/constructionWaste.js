import { buildMaterialTakeoff } from "./materialTakeoff";

const TARGET_WASTE_PERCENT = 5;
const SKIP_CAPACITY_M3 = 4;

function modeledWastePercent(estimate, stage) {
  if (stage === "roofing") {
    const baseArea = estimate.roofing?.planAreaM2 * estimate.roofing?.slopeFactor;
    return baseArea > 0
      ? Math.max(0, ((estimate.roofing.roofAreaM2 / baseArea) - 1) * 100)
      : 0;
  }
  if (stage === "flooring") return Math.max(0, Number(estimate.flooring?.wastePercent) || 0);

  return {
    earthworks: 5,
    rebar: 5,
    foundationWalls: 5,
    surfaceBed: 15,
    wetWorks: 5,
    structural: 5,
    electrical: 10,
    ceilings: 10,
    externalWorks: 5,
  }[stage] || 0;
}

function estimateMaterialWasteCost(estimate) {
  const stages = [
    "preliminaries",
    "earthworks",
    "rebar",
    "foundationWalls",
    "surfaceBed",
    "openings",
    "wetWorks",
    "structural",
    "roofing",
    "plumbing",
    "electrical",
    "plasterPaint",
    "ceilings",
    "flooring",
    "cupboards",
    "secondFix",
    "externalWorks",
    "extras",
  ];

  return stages.reduce((total, stageName) => {
    const stage = estimate[stageName];
    if (!stage) return total;
    const topUpPercent = Math.max(
      0,
      TARGET_WASTE_PERCENT - modeledWastePercent(estimate, stageName)
    );
    return total + Math.max(0, Number(stage.materialCost) || 0) * (topUpPercent / 100);
  }, 0);
}

export function calculateConstructionWaste(estimate, projectState, prices) {
  if (projectState.projectType === "renovation") {
    const loadingRate = prices.constructionWasteLoadingPerM3 ?? 70;
    return {
      materialWastePercent: 0,
      materialWasteCost: 0,
      wasteMassKg: 0,
      wasteVolumeM3: 0,
      skipCapacityM3: SKIP_CAPACITY_M3,
      skipCount: 0,
      skipRate: prices.skip4m3HireDumpEach ?? 0,
      skipCost: 0,
      loadingRate,
      loadingCost: 0,
      unweightedMaterials: [],
      totalCost: 0,
      materialCost: 0,
      labourCost: 0,
    };
  }

  const rows = buildMaterialTakeoff(estimate, projectState);
  const wasteMassKg = rows.reduce(
    (total, row) => total + (row.estimatedWasteMassKg ?? 0),
    0
  );
  const unweightedMaterials = rows
    .filter((row) => row.weightEstimateIncomplete && row.totalWasteQuantity > 0)
    .map((row) => row.material);
  const bulkDensityKgPerM3 = Math.max(
    1,
    Number(prices.constructionRubbleDensityKgPerM3) || 1200
  );
  const wasteVolumeM3 = wasteMassKg / bulkDensityKgPerM3;
  const skipCount =
    wasteVolumeM3 > 0 ? Math.ceil(wasteVolumeM3 / SKIP_CAPACITY_M3) : 0;
  const fallbackSkipRate = (Number(prices.skip6m3HireEach) || 0) * (4 / 6);
  const skipRate = Math.max(
    0,
    Number(prices.skip4m3HireDumpEach ?? fallbackSkipRate) || 0
  );
  const skipCost = skipCount * skipRate;
  const loadingRate = Math.max(
    0,
    Number(prices.constructionWasteLoadingPerM3) || 0
  );
  const loadingCost = wasteVolumeM3 * loadingRate;
  const materialWasteCost = estimateMaterialWasteCost(estimate);

  return {
    materialWastePercent: TARGET_WASTE_PERCENT,
    materialWasteCost,
    wasteMassKg: +wasteMassKg.toFixed(2),
    wasteVolumeM3: +wasteVolumeM3.toFixed(2),
    bulkDensityKgPerM3,
    skipCapacityM3: SKIP_CAPACITY_M3,
    skipCount,
    skipRate,
    skipCost,
    loadingRate,
    loadingCost,
    unweightedMaterials,
    totalCost: materialWasteCost + skipCost + loadingCost,
    materialCost: materialWasteCost + skipCost,
    labourCost: loadingCost,
  };
}
