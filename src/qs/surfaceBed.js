export function calculateSurfaceBed(surfaceBed, room, prices) {
  const {
    hardcoreThicknessMm,
    blindingThicknessMm,
    slabThicknessMm,
    includeMesh,
    includeSoilPoisoning,
    includeEdgeFormwork,
  } = surfaceBed;

  const length = Math.max(0, room.length);
  const width = Math.max(0, room.width);
  const area = +(length * width).toFixed(2);
  const perimeter = +(2 * (length + width)).toFixed(2);

  // Hardcore fill (compaction factor ~1.25x loose delivery volume)
  const hardcoreM3 = +(area * (Math.max(0, hardcoreThicknessMm) / 1000) * 1.25).toFixed(2);

  // River-sand blinding layer under DPM (1.1x allowance)
  const blindingSandM3 = +(area * (Math.max(0, blindingThicknessMm) / 1000) * 1.1).toFixed(2);

  // Under-slab termite / soil poisoning treatment (m² of slab footprint)
  const soilPoisonAreaM2 = includeSoilPoisoning ? area : 0;

  // 250-micron USB damp-proof membrane (+15% for 150mm laps & upturns)
  const dpmAreaM2 = +(area * 1.15).toFixed(1);

  // Ref 193 welded mesh sheets (standard SA sheet: 6.0m x 2.4m = 14.4 m², +15% laps)
  const meshSheets = includeMesh ? Math.ceil((area * 1.15) / 14.4) : 0;

  // Perimeter slab edge formwork / shuttering (linear metres around footprint)
  const edgeFormworkM = includeEdgeFormwork ? perimeter : 0;

  // Concrete surface bed (+5% site waste)
  const slabConcreteM3 = +(area * Math.max(0.075, slabThicknessMm / 1000) * 1.05).toFixed(2);

  // Site-batched 25 MPa mix equivalent per m³ (7.5 bags 42.5N cement, 0.62 m³ sand, 0.65 m³ stone)
  const cementBags = Math.ceil(slabConcreteM3 * 7.5);
  const sandM3 = +(slabConcreteM3 * 0.62).toFixed(2);
  const stoneM3 = +(slabConcreteM3 * 0.65).toFixed(2);

  // Placing, vibrating, and power-floating/wood-floating labour
  const labourDays = area > 0 ? Math.max(1, Math.ceil(area / 25)) : 0;

  const materialCost =
    hardcoreM3 * prices.hardcorePerM3 +
    (blindingSandM3 + sandM3) * prices.sandPerM3 +
    soilPoisonAreaM2 * prices.soilPoisonPerM2 +
    dpmAreaM2 * prices.usbDpmPerM2 +
    meshSheets * prices.ref193Sheet +
    edgeFormworkM * prices.edgeFormworkPerM +
    cementBags * prices.cement50kg +
    stoneM3 * prices.stone19mmPerM3;

  const labourCost = labourDays * (prices.bricklayerDay + prices.labourerDay * 2);

  return {
    area,
    hardcoreM3,
    blindingSandM3,
    soilPoisonAreaM2,
    dpmAreaM2,
    meshSheets,
    edgeFormworkM,
    slabConcreteM3,
    cementBags,
    sandM3,
    stoneM3,
    labourDays,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
