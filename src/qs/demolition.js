export function calculateDemolition(demo = {}, prices = {}) {
  const wall220M2 = Math.max(0, Number(demo.demolish220WallM2) || 0);
  const wall110M2 = Math.max(0, Number(demo.demolish110WallM2) || 0);
  const breakthroughs = Math.max(0, Math.round(Number(demo.breakthroughCount) || 0));
  const chipPlasterM2 = Math.max(0, Number(demo.chipPlasterM2) || 0);
  const liftTilesM2 = Math.max(0, Number(demo.liftFloorTilesM2) || 0);
  const stripRoofM2 = Math.max(0, Number(demo.stripRoofM2) || 0);
  const stripCupboardsLm = Math.max(0, Number(demo.stripCupboardsLm) || 0);
  const stripSanitary = Math.max(0, Math.round(Number(demo.stripSanitaryCount) || 0));
  const dustHoardingM = Math.max(0, Number(demo.dustHoardingM) || 0);
  const makeGoodOpenings = Boolean(demo.makeGoodReveals ?? true);
  const rubbleRemovalMethod =
    demo.rubbleRemovalMethod === "cartAway" ? "cartAway" : "skip";

  const neatRubbleM3 =
    wall220M2 * 0.22 +
    wall110M2 * 0.11 +
    breakthroughs * 0.55 +
    chipPlasterM2 * 0.02 +
    liftTilesM2 * 0.035 +
    stripRoofM2 * 0.025 +
    stripCupboardsLm * 0.18 +
    stripSanitary * 0.12;
  const bulkedRubbleM3 = +(neatRubbleM3 * 1.35).toFixed(2);
  const rubbleWastePercent = 5;
  const rubbleWasteM3 = +(bulkedRubbleM3 * (rubbleWastePercent / 100)).toFixed(2);
  const rubbleRemovalM3 = +(bulkedRubbleM3 + rubbleWasteM3).toFixed(2);
  const skips6m3 = rubbleRemovalM3 > 0 ? Math.ceil(rubbleRemovalM3 / 6) : 0;

  const cartAwayRate = prices.rubbleCartAwayPerM3 ?? 290;
  const skipRate = prices.skip6m3HireEach ?? 1450;
  const rubbleRemovalCost = rubbleRemovalM3 * cartAwayRate;
  const skipCost = skips6m3 * skipRate;
  const disposalCost = rubbleRemovalMethod === "skip" ? skipCost : rubbleRemovalCost;
  const propRate = prices.breakthroughPropEach ?? 2950;
  const hoardingRate = prices.dustHoardingPerM ?? 165;
  const makeGoodMaterialRate = prices.makeGoodRevealsMaterialEach ?? 950;
  const breakthroughLabourRate = prices.breakthroughLabourEach ?? 2600;
  const makeGoodLabourRate = prices.makeGoodRevealsLabourEach ?? 1150;
  const hoardingLabourRate = prices.dustHoardingLabourPerM ?? 75;

  const materialCost =
    breakthroughs * (propRate + (makeGoodOpenings ? makeGoodMaterialRate : 0)) +
    dustHoardingM * hoardingRate +
    disposalCost;

  const labourCost =
    wall220M2 * (prices.demo220WallLabourPerM2 ?? 240) +
    wall110M2 * (prices.demo110WallLabourPerM2 ?? 145) +
    breakthroughs * (breakthroughLabourRate + (makeGoodOpenings ? makeGoodLabourRate : 0)) +
    chipPlasterM2 * (prices.chipPlasterPerM2 ?? 85) +
    liftTilesM2 * (prices.liftTilesPerM2 ?? 95) +
    stripRoofM2 * (prices.stripRoofPerM2 ?? 110) +
    stripCupboardsLm * (prices.stripCupboardsPerLm ?? 210) +
    stripSanitary * (prices.stripSanitaryEach ?? 320) +
    dustHoardingM * hoardingLabourRate;

  return {
    wall220M2,
    wall110M2,
    breakthroughs,
    chipPlasterM2,
    liftTilesM2,
    stripRoofM2,
    stripCupboardsLm,
    stripSanitary,
    neatRubbleM3: +neatRubbleM3.toFixed(2),
    bulkedRubbleM3,
    rubbleWastePercent,
    rubbleWasteM3,
    rubbleRemovalM3,
    rubbleRemovalMethod,
    skips6m3,
    skip6m3Rate: skipRate,
    skipCost,
    disposalCost,
    rubbleCartAwayRate: cartAwayRate,
    rubbleRemovalCost,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
