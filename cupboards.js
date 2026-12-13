export function calculateCupboards(
  {
    cupboardLm = 0,
    kitchenCupboardLm,
    bedroomCupboardLm,
    cupboardTier = "melamine",
    countertopType = "quartz",
  },
  prices
) {
  const kitchenLm = Math.max(
    0,
    kitchenCupboardLm !== undefined ? Number(kitchenCupboardLm) || 0 : Number(cupboardLm) || 0
  );
  const bedroomLm = Math.max(0, Number(bedroomCupboardLm) || 0);
  const totalLm = +(kitchenLm + bedroomLm).toFixed(1);

  const unitRate = prices.cupboardPerLm[cupboardTier] ?? prices.cupboardPerLm.melamine;
  // Countertops (600mm deep) apply to kitchen cupboard runs only
  const countertopM2 = +(kitchenLm * 0.6).toFixed(2);
  const topRate = prices.countertopPerM2[countertopType] ?? prices.countertopPerM2.quartz;
  const cutouts = kitchenLm >= 2 ? 2 : kitchenLm > 0 ? 1 : 0;

  const cost =
    totalLm * unitRate +
    countertopM2 * topRate +
    cutouts * prices.countertopCutoutEach;

  return {
    kitchenLm,
    bedroomLm,
    cupboardLm: totalLm,
    countertopM2,
    cutouts,
    cost,
    totalCost: cost,
  };
}
