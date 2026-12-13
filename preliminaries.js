export function calculatePreliminaries(preliminaries, room, prices) {
  const {
    clearOverhangM,
    topsoilDepthMm,
    buildMonths,
    includeSiteToilet,
    includeTempServices,
    includeSecurityFence,
    includeCompliance,
  } = preliminaries;

  const overhang = Math.max(0, clearOverhangM);
  const clearLength = Math.max(0, room.length + overhang * 2);
  const clearWidth = Math.max(0, room.width + overhang * 2);
  const clearedAreaM2 = +(clearLength * clearWidth).toFixed(1);

  // Topsoil strip volume (bulked by 25% for stockpile or cart-away)
  const topsoilNeatM3 = +(clearedAreaM2 * (Math.max(0, topsoilDepthMm) / 1000)).toFixed(2);
  const topsoilBulkedM3 = +(topsoilNeatM3 * 1.25).toFixed(2);

  // Setting out profiles (timber hurdles, pegs, and builder's line around cleared perimeter)
  const settingOutPerimeterM = +(2 * (clearLength + clearWidth)).toFixed(1);
  const settingOutCost = settingOutPerimeterM * prices.settingOutPerM;

  const clearingCost =
    clearedAreaM2 * prices.siteClearPerM2 +
    topsoilBulkedM3 * prices.rubbleCartAwayPerM3;

  const months = Math.max(1, buildMonths);
  const monthlySiteCost =
    (includeSiteToilet ? prices.siteToiletPerMonth * months : 0) +
    (includeTempServices ? prices.tempServicesPerMonth * months : 0);

  const fenceCost = includeSecurityFence ? settingOutPerimeterM * prices.tempFencePerM : 0;
  const complianceCost = includeCompliance ? prices.complianceAllowance : 0;

  const totalCost = clearingCost + settingOutCost + monthlySiteCost + fenceCost + complianceCost;

  return {
    clearedAreaM2,
    topsoilNeatM3,
    topsoilBulkedM3,
    settingOutPerimeterM,
    clearingCost,
    settingOutCost,
    monthlySiteCost,
    fenceCost,
    complianceCost,
    totalCost,
  };
}
