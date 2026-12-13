// Standard steel unit mass (kg/m) = d^2 / 162 (SANS 920 / SANS 282 convention)
const UNIT_MASS_KG_PER_M = {
  R8: +(64 / 162).toFixed(3),   // 0.395 kg/m (mild steel links/stirrups)
  R10: +(100 / 162).toFixed(3), // 0.617 kg/m
  Y10: +(100 / 162).toFixed(3), // 0.617 kg/m (high-yield deformed)
  Y12: +(144 / 162).toFixed(3), // 0.889 kg/m
  Y16: +(256 / 162).toFixed(3), // 1.580 kg/m
};

const BAR_DIAMETER_M = {
  R8: 0.008,
  R10: 0.01,
  Y10: 0.01,
  Y12: 0.012,
  Y16: 0.016,
};

export function calculateRebar(rebar, earthworks, prices) {
  if (!rebar.enabled) {
    return {
      enabled: false,
      schedule: [],
      totalMassKg: 0,
      stockBars6m: 0,
      tieWireKg: 0,
      materialCost: 0,
      labourCost: 0,
      totalCost: 0,
    };
  }

  const cover = Math.max(0.03, rebar.coverMm / 1000);
  const runLength = Math.max(0, earthworks.effectiveFootingLength || earthworks.trenchLength);
  if (runLength <= 0) {
    return {
      enabled: true,
      schedule: [],
      totalMassKg: 0,
      stockBars6m: 0,
      tieWireKg: 0,
      materialCost: 0,
      labourCost: 0,
      totalCost: 0,
    };
  }
  const footingWidth = Math.max(0.3, earthworks.trenchWidth);
  const footingDepth = Math.max(0.15, earthworks.footingThickness);

  // 1. Longitudinal main bars (shape code 20 straight with 40d tension lap splices on 6m stock bars)
  const mainDia = BAR_DIAMETER_M[rebar.mainBarType] || 0.012;
  const lapLength = +(40 * mainDia).toFixed(2);
  const effectiveBarAdvance = Math.max(1, 6 - lapLength);
  const runsNeeded = Math.max(1, Math.ceil(runLength / effectiveBarAdvance));
  const mainBarCount = Math.max(2, rebar.mainBarCount) * runsNeeded;
  const mainCutLength = +(Math.min(6, runLength / runsNeeded + lapLength)).toFixed(2);
  const mainTotalLength = +(mainBarCount * mainCutLength).toFixed(2);
  const mainMassKg = +(mainTotalLength * (UNIT_MASS_KG_PER_M[rebar.mainBarType] || 0.889)).toFixed(1);

  // 2. Transverse distribution / tie bars across footing width (shape code 37 with 90° end hooks)
  const spacing = Math.max(0.1, rebar.crossBarSpacingMm / 1000);
  const crossCount = Math.max(2, Math.ceil(runLength / spacing) + 1);
  const innerWidth = Math.max(0.15, footingWidth - 2 * cover);
  const hookLeg = Math.max(0.075, +(footingDepth - 2 * cover).toFixed(2));
  const crossCutLength = +(innerWidth + 2 * hookLeg).toFixed(2);
  const crossTotalLength = +(crossCount * crossCutLength).toFixed(2);
  const crossMassKg = +(crossTotalLength * (UNIT_MASS_KG_PER_M[rebar.crossBarType] || 0.395)).toFixed(1);

  // 3. Step dowel / cranked continuity bars at each foundation step (shape code 41 / Z-bar)
  const stepCount = earthworks.stepCount || 0;
  const dowelCount = stepCount > 0 ? stepCount * Math.max(2, rebar.mainBarCount) : 0;
  const stepDrop = earthworks.actualStepHeight || 0;
  const dowelCutLength = stepCount > 0 ? +(2 * lapLength + stepDrop).toFixed(2) : 0;
  const dowelTotalLength = +(dowelCount * dowelCutLength).toFixed(2);
  const dowelMassKg = +(dowelTotalLength * (UNIT_MASS_KG_PER_M[rebar.mainBarType] || 0.889)).toFixed(1);

  const schedule = [
    {
      barMark: "01",
      member: "Strip Footing Main",
      typeSize: rebar.mainBarType,
      shapeCode: "20 (Straight)",
      qty: mainBarCount,
      cutLengthM: mainCutLength,
      totalLengthM: mainTotalLength,
      massKg: mainMassKg,
      dimensions: `L = ${Math.round(mainCutLength * 1000)} mm (lap ${Math.round(lapLength * 1000)} mm)`,
    },
    {
      barMark: "02",
      member: "Footing Cross / Links",
      typeSize: rebar.crossBarType,
      shapeCode: "37 (U-Bar)",
      qty: crossCount,
      cutLengthM: crossCutLength,
      totalLengthM: crossTotalLength,
      massKg: crossMassKg,
      dimensions: `A = ${Math.round(hookLeg * 1000)}, B = ${Math.round(innerWidth * 1000)}, C = ${Math.round(hookLeg * 1000)} mm`,
    },
  ];

  if (dowelCount > 0) {
    schedule.push({
      barMark: "03",
      member: "Step Crank Dowels",
      typeSize: rebar.mainBarType,
      shapeCode: "41 (Crank)",
      qty: dowelCount,
      cutLengthM: dowelCutLength,
      totalLengthM: dowelTotalLength,
      massKg: dowelMassKg,
      dimensions: `A = ${Math.round(lapLength * 1000)}, B = ${Math.round(stepDrop * 1000)}, C = ${Math.round(lapLength * 1000)} mm`,
    });
  }

  // Add 5% cutting/wastage allowance to mass and 6m stock bar purchase count
  const netMassKg = mainMassKg + crossMassKg + dowelMassKg;
  const totalMassKg = +(netMassKg * 1.05).toFixed(1);
  const totalLinearM = (mainTotalLength + crossTotalLength + dowelTotalLength) * 1.05;
  const stockBars6m = Math.ceil(totalLinearM / 6);
  const tieWireKg = +(Math.max(0.5, totalMassKg * 0.015)).toFixed(1);

  const materialCost =
    totalMassKg * prices.rebarPerKg +
    tieWireKg * prices.tieWirePerKg;

  // Steel-fixing labour (rate per kg cut, bent, and tied in trench)
  const labourCost = totalMassKg * prices.steelFixingPerKg;

  return {
    enabled: true,
    schedule,
    totalMassKg,
    stockBars6m,
    tieWireKg,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
