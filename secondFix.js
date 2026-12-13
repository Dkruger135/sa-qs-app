export function calculateSecondFix(secondFix, electrical, prices) {
  const {
    toilets = 0,
    basins = 0,
    showers = 0,
    baths = 0,
    kitchenSinks = 0,
    kitchenTaps = 0,
    bathroomTaps = 0,
    towelRails = 0,
    toiletRollHolders = 0,
    bathroomAccessorySets = 0,
    finishTier = "mid",
  } = secondFix;

  const tierMultiplier =
    finishTier === "luxury" ? 1.65 : finishTier === "budget" ? 0.78 : 1;

  const wcCount = Math.max(0, Number(toilets) || 0);
  const basinCount = Math.max(0, Number(basins) || 0);
  const showerCount = Math.max(0, Number(showers) || 0);
  const bathCount = Math.max(0, Number(baths) || 0);
  const sinkCount = Math.max(0, Number(kitchenSinks) || 0);
  const kitchTapCount = Math.max(0, Number(kitchenTaps) || 0);
  const bathTapCount = Math.max(0, Number(bathroomTaps) || 0);
  const railCount = Math.max(0, Number(towelRails) || 0);
  const holderCount = Math.max(0, Number(toiletRollHolders) || 0);
  const accSetCount = Math.max(0, Number(bathroomAccessorySets) || 0);

  const sanitaryFixtures =
    wcCount + basinCount + showerCount + bathCount + sinkCount;
  const tapAndAccessoryCount =
    kitchTapCount + bathTapCount + railCount + holderCount + accSetCount;

  const sanitaryMaterialCost =
    (wcCount * prices.toiletSetEach +
      basinCount * (prices.basinMixerSetEach * 0.65) +
      showerCount * (prices.showerScreenMixerEach * 0.72) +
      bathCount * (prices.bathMixerSetEach * 0.7) +
      sinkCount * (prices.kitchenSinkMixerEach * 0.62) +
      kitchTapCount * (prices.kitchenTapEach ?? 1850) +
      bathTapCount * (prices.bathroomTapEach ?? 1650) +
      railCount * (prices.towelRailEach ?? 680) +
      holderCount * (prices.toiletRollHolderEach ?? 340) +
      accSetCount * (prices.robeHookMirrorSetEach ?? 1450)) *
    tierMultiplier;

  const sanitaryLabourCost =
    sanitaryFixtures * prices.secondFixPlumberPerFixture +
    tapAndAccessoryCount * (prices.secondFixAccessoryLabour ?? 185);
  const sanitaryTotalCost = sanitaryMaterialCost + sanitaryLabourCost;

  const electricalTrimCount = electrical.totalPoints || 0;
  const electricalTrimMaterialCost =
    electricalTrimCount * prices.electricalTrimPerPoint * tierMultiplier;
  const electricalTrimLabourCost =
    electricalTrimCount * prices.secondFixSparkyPerPoint;
  const electricalTrimTotalCost =
    electricalTrimMaterialCost + electricalTrimLabourCost;

  const materialCost = sanitaryMaterialCost + electricalTrimMaterialCost;
  const labourCost = sanitaryLabourCost + electricalTrimLabourCost;

  return {
    sanitaryFixtures: sanitaryFixtures + tapAndAccessoryCount,
    electricalTrimCount,
    sanitaryTotalCost,
    electricalTrimTotalCost,
    materialCost,
    labourCost,
    totalCost: sanitaryTotalCost + electricalTrimTotalCost,
  };
}
