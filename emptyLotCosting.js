import { rollupRoomSchedule } from "./roomSchedule";

export function computeEmptyLotToHandover({
  rooms = [],
  extracted = null,
  floors = 1,
  prices = {},
  prelimPct = 8,
  contingencyPct = 5,
  includeVat = true,
}) {
  const levelCount = Math.max(1, Math.min(30, Math.round(Number(floors) || 1)));
  const isMulti = levelCount >= 2;
  const upperLevels = levelCount - 1;

  const roomAreaSum = rooms.reduce((s, r) => s + (Number(r.areaM2) || 0), 0);
  const totalGfaM2 = Math.max(
    0,
    +(roomAreaSum || Number(extracted?.floorAreaM2) || 0).toFixed(2)
  );
  if (totalGfaM2 <= 0) {
    return {
      totalGfaM2: 0, footprintM2: 0, levelCount, engineering: null, lines: [],
      netCost: 0, prelims: 0, contingency: 0, exclVat: 0, vat: 0, totalInclVat: 0,
    };
  }

  const footprintM2 = +(totalGfaM2 / levelCount).toFixed(2);
  const extPerimM = +(4 * Math.sqrt(footprintM2) * 1.12).toFixed(1);
  const wallHeightM = Math.max(2.4, Number(extracted?.wallHeight) || 2.7);

  // SANS 10100-1 / SANS 10400-H floor-scaled foundations, pads, columns, beams & steel
  const concGrade = levelCount >= 3 ? "30 MPa" : "25 MPa";
  const footingWidthM = +Math.min(1.5, 0.6 + upperLevels * 0.15).toFixed(2);
  const footingDepthM = +Math.min(0.6, 0.25 + upperLevels * 0.05).toFixed(2);
  const trenchDepthM = +Math.min(1.8, 0.75 + upperLevels * 0.15).toFixed(2);
  const steelKgPerM = +(4.2 + upperLevels * 2.6).toFixed(1);

  const stripLengthM = +(extPerimM * 1.38).toFixed(1);
  const trenchExcavM3 = +(stripLengthM * (footingWidthM + 0.15) * trenchDepthM).toFixed(2);
  const footingConcM3 = +(stripLengthM * footingWidthM * footingDepthM).toFixed(2);
  const footingSteelKg = +(stripLengthM * steelKgPerM).toFixed(1);
  const foundationWallM2 = +(stripLengthM * (trenchDepthM - footingDepthM + 0.3)).toFixed(1);

  const gridSpanM = 4.5;
  const colCount = isMulti ? Math.max(4, Math.ceil(footprintM2 / (gridSpanM * gridSpanM)) + 2) : 0;
  const padSideM = isMulti ? +Math.min(2.4, 1.0 + upperLevels * 0.22).toFixed(2) : 0;
  const padDepthM = isMulti ? +Math.min(0.75, 0.3 + upperLevels * 0.08).toFixed(2) : 0;
  const padConcM3 = +(colCount * padSideM * padSideM * padDepthM).toFixed(2);
  const padSteelKg = +(padConcM3 * 95).toFixed(1);

  const colSectionMm = levelCount >= 4 ? 350 : levelCount >= 3 ? 300 : 230;
  const colConcM3 = +(colCount * Math.pow(colSectionMm / 1000, 2) * wallHeightM * levelCount).toFixed(2);
  const colSteelKg = +(colConcM3 * (135 + upperLevels * 15)).toFixed(1);

  const beamLengthM = isMulti ? +(extPerimM * 1.25 * upperLevels).toFixed(1) : 0;
  const beamDepthMm = Math.min(600, 350 + upperLevels * 50);
  const beamConcM3 = +(beamLengthM * 0.23 * (beamDepthMm / 1000)).toFixed(2);
  const beamSteelKg = +(beamConcM3 * 125).toFixed(1);

  const slabConcM3 = +(footprintM2 * 0.1).toFixed(2);
  const meshAreaM2 = +(footprintM2 * 1.12).toFixed(1);
  const suspendedSlabM2 = +(upperLevels * footprintM2).toFixed(1);
  const suspendedSteelKg = +(suspendedSlabM2 * (14.5 + Math.max(0, upperLevels - 1) * 1.5)).toFixed(1);
  const totalSteelKg = +(footingSteelKg + padSteelKg + colSteelKg + beamSteelKg + suspendedSteelKg).toFixed(1);

  const extWallM2 = +(extPerimM * wallHeightM * levelCount * 0.84).toFixed(1);
  const intWallM2 = +(totalGfaM2 * 0.72).toFixed(1);
  const roofAreaM2 = +(footprintM2 * 1.18).toFixed(1);
  const bedCount = Math.max(1, rooms.filter((r) => r.type === "bedroom").length || Math.round(totalGfaM2 / 42));
  const bathCount = Math.max(1, rooms.filter((r) => r.type === "bathroom").length || Math.max(1, Math.round(bedCount * 0.65)));
  const doors = Math.max(1, Math.round(Number(extracted?.doorCount) || bedCount + bathCount + 2 + levelCount));
  const windows = Math.max(1, Math.round(Number(extracted?.windowCount) || bedCount + bathCount + 2 + levelCount));
  const wetPoints = Math.max(2, Math.round(Number(extracted?.wetPoints) || bathCount * 3 + 2 * Math.max(1, Math.ceil(levelCount / 2))));
  const lightPoints = Math.max(6, Math.round(Number(extracted?.lightPoints) || totalGfaM2 / 11));
  const plugPoints = Math.max(8, Math.round(Number(extracted?.plugPoints) || totalGfaM2 / 9));
  const switchPoints = Math.max(5, Math.round(Number(extracted?.switchPoints) || lightPoints * 0.65));

  const roomRollup = rollupRoomSchedule(rooms, prices);
  const steelRateKg = prices.rebarPerKg ?? 24.5;
  const concRateM3 = (prices.concrete25MpaPerM3 ?? 1950) + (levelCount >= 3 ? 210 : 0);

  const lines = [
    {
      stage: "1. Site Clearance & Setting Out",
      spec: `Clear topsoil 150 mm (${footprintM2} m²), profiles & pegging`,
      qty: `${footprintM2} m²`,
      cost: +(footprintM2 * 68 + 6500).toFixed(2),
    },
    {
      stage: "2. Foundations, Pad Bases & Steel",
      spec: `${Math.round(footingWidthM * 1000)}×${Math.round(footingDepthM * 1000)} mm ${concGrade} strip (${stripLengthM} m), ${Math.round(trenchDepthM * 1000)} mm trench${isMulti ? `, ${colCount} pads (${padSideM}×${padSideM}×${padDepthM} m)` : ""}, ${(footingSteelKg + padSteelKg).toFixed(0)} kg Y12/Y16/R8`,
      qty: `${+(footingConcM3 + padConcM3).toFixed(1)} m³`,
      cost: +(trenchExcavM3 * 245 + (footingConcM3 + padConcM3) * concRateM3 + (footingSteelKg + padSteelKg) * steelRateKg + foundationWallM2 * 490).toFixed(2),
    },
    {
      stage: "3. Surface Bed, DPM & Mesh",
      spec: `Hardcore fill, 50 mm sand blinding, 250-µm DPM, ${isMulti ? "Ref 245" : "Ref 193"} mesh & 100 mm slab`,
      qty: `${footprintM2} m²`,
      cost: +(footprintM2 * 235 + meshAreaM2 * (isMulti ? 92 : 68) + slabConcM3 * concRateM3).toFixed(2),
    },
    ...(isMulti
      ? [
          {
            stage: `4. RC Columns & Downstand Beams (${levelCount} floors)`,
            spec: `${colCount}× ${colSectionMm}×${colSectionMm} mm ${concGrade} columns, ${beamLengthM} m 230×${beamDepthMm} mm beams, formwork & ${(colSteelKg + beamSteelKg).toFixed(0)} kg Y16/Y20/R8`,
            qty: `${+(colConcM3 + beamConcM3).toFixed(1)} m³`,
            cost: +((colConcM3 + beamConcM3) * (concRateM3 + 1450) + (colSteelKg + beamSteelKg) * steelRateKg).toFixed(2),
          },
          {
            stage: `5. Suspended RC Slabs & Stairs (${upperLevels} upper floor${upperLevels > 1 ? "s" : ""})`,
            spec: `175 mm ${concGrade} slab, decking/propping, ${suspendedSteelKg} kg Y12 rebar & ${upperLevels} RC stair flight(s)`,
            qty: `${suspendedSlabM2} m²`,
            cost: +(suspendedSlabM2 * 1420 + suspendedSteelKg * steelRateKg + upperLevels * 48500).toFixed(2),
          },
        ]
      : []),
    {
      stage: "6. Superstructure Masonry & Lintels",
      spec: `220 mm cavity ext walls (${extWallM2} m²), 110 mm int walls (${intWallM2} m²) & precast lintels`,
      qty: `${+(extWallM2 + intWallM2).toFixed(1)} m²`,
      cost: +(extWallM2 * 760 + intWallM2 * 430).toFixed(2),
    },
    {
      stage: "7. Roof Structure, Underlay & Covering",
      spec: "SANS 10400-L timber trusses, membrane, roof covering, fascias, gutters & downpipes",
      qty: `${roofAreaM2} m²`,
      cost: +(roofAreaM2 * 980).toFixed(2),
    },
    {
      stage: "8. Doors & Aluminium Windows",
      spec: `${doors} doors (frames & ironmongery) + ${windows} glazed aluminium windows`,
      qty: `${doors + windows} No`,
      cost: +(doors * 4650 + windows * 6450).toFixed(2),
    },
    {
      stage: "9. Plumbing & Drainage (SANS 10252 / 10254)",
      spec: `${wetPoints} wet points, uPVC waste/soil, copper/PEX supply & ${Math.ceil(levelCount / 2)}× 150 L geyser(s)`,
      qty: `${wetPoints} pts`,
      cost: +(wetPoints * 5400 + Math.ceil(levelCount / 2) * 16500).toFixed(2),
    },
    {
      stage: "10. Electrical & SANS 10142-1 CoC",
      spec: `${lightPoints} lights, ${plugPoints} plugs, ${switchPoints} switches, DB board & CoC`,
      qty: `${lightPoints + plugPoints} pts`,
      cost: +(lightPoints * 1150 + plugPoints * 1350 + switchPoints * 950 + 14500 + (prices.electricalCoc ?? 3400)).toFixed(2),
    },
    {
      stage: "11. Internal Finishes, Ceilings, Cornices, Skirtings & BICs",
      spec: `Floors, wall & ceiling paint, ceilings (${roomRollup.ceilingM2.toFixed(0)} m²), cornices, skirtings & cupboards (${roomRollup.cupboardLm.toFixed(1)} m)`,
      qty: `${totalGfaM2} m²`,
      cost: +roomRollup.grandTotal.toFixed(2),
    },
    {
      stage: "12. External Aprons, Paving & Site Handover",
      spec: "900 mm perimeter concrete apron, driveway allowance, builder's clean & rubble cart-away",
      qty: `${extPerimM} m`,
      cost: +(extPerimM * 520 + 28000).toFixed(2),
    },
  ];

  const netCost = +lines.reduce((sum, item) => sum + item.cost, 0).toFixed(2);
  const prelims = +(netCost * (prelimPct / 100)).toFixed(2);
  const contingency = +((netCost + prelims) * (contingencyPct / 100)).toFixed(2);
  const exclVat = +(netCost + prelims + contingency).toFixed(2);
  const vat = includeVat ? +(exclVat * 0.15).toFixed(2) : 0;
  return {
    totalGfaM2, footprintM2, levelCount,
    engineering: {
      footingWidthMm: Math.round(footingWidthM * 1000),
      footingDepthMm: Math.round(footingDepthM * 1000),
      trenchDepthMm: Math.round(trenchDepthM * 1000),
      footingSteelKg: +(footingSteelKg + padSteelKg).toFixed(1),
      suspendedSteelKg: +(colSteelKg + beamSteelKg + suspendedSteelKg).toFixed(1),
      totalSteelKg,
    },
    lines, netCost, prelims, contingency, exclVat, vat, totalInclVat: +(exclVat + vat).toFixed(2),
  };
}
