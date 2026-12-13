const pos = (v, fb) => (v != null && Number.isFinite(+v) && +v > 0 ? +v : fb);
const nn = (v, fb) => (v != null && Number.isFinite(+v) && +v >= 0 ? +v : fb);
const cnt = (v, fb) => Math.round(nn(v, fb));
const pick = (v, ok, fb) => (ok.includes(v) ? v : fb);
const bool = (v, fb) => (typeof v === "boolean" ? v : fb);

export function applyFullPlanData(data, current, setters) {
  const { room } = current;
  const nextL = pos(data.length, room.length);
  const nextW = pos(data.width, room.width);
  const perim = pos(data.trueExternalPerimeterM, +(2 * (nextL + nextW)).toFixed(1));
  const storeys = Math.max(1, Math.round(Number(data.floors ?? data.storeys) || 1));
  const grossArea = pos(
    data.trueFloorAreaM2 ?? data.floorAreaM2,
    +(nextL * nextW).toFixed(1)
  );
  const footprintArea = pos(
    data.footprintAreaM2,
    +(grossArea / storeys).toFixed(1)
  );
  const upperFloorArea = nn(
    data.upperFloorAreaM2,
    storeys > 1 ? +(Math.max(0, grossArea - footprintArea).toFixed(1)) : 0
  );

  const windowSchedule = Array.isArray(data.windowSchedule)
    ? data.windowSchedule
        .filter((w) => w && +w.widthM > 0 && +w.heightM > 0 && +w.qty > 0)
        .map((w, i) => ({
          id: `pdf-win-${Date.now()}-${i}`,
          label: w.label || `${Math.round(+w.widthM * 1000)} × ${Math.round(+w.heightM * 1000)} mm`,
          widthM: +(+w.widthM).toFixed(3),
          heightM: +(+w.heightM).toFixed(3),
          qty: Math.max(1, Math.round(+w.qty)),
          type: pick(w.type, ["aluminium", "doubleGlazed", "steel"], "aluminium"),
        }))
    : [];

  const doors = Array.isArray(data.doorSchedule) ? data.doorSchedule : [];
  const intDoorsFromSched = doors
    .filter((d) => d && d.location === "internal")
    .reduce((s, d) => s + Math.max(0, Math.round(+d.qty || 0)), 0);
  const extDoorsFromSched = doors
    .filter((d) => d && d.location !== "internal")
    .reduce((s, d) => s + Math.max(0, Math.round(+d.qty || 0)), 0);

  setters.setRoom((p) => {
    const prevDemo = p.demolition || {};
    return {
      ...p,
      length: nextL,
      width: nextW,
      trueFloorAreaM2: grossArea,
      trueFootprintAreaM2: footprintArea,
      trueExternalPerimeterM: perim,
      upperFloorAreaM2: upperFloorArea,
      planShape: pick(data.planShape, ["rectangle", "l-shape", "u-shape", "t-shape", "angled"], "rectangle"),
      externalCornerCount: cnt(data.externalCornerCount, 4),
      wallHeight: pos(data.wallHeight, p.wallHeight),
      internalWallLengthM: nn(data.internalWallLengthM, p.internalWallLengthM),
      kitchenCupboardLm: nn(data.kitchenCupboardLm ?? data.cupboardLm, p.kitchenCupboardLm ?? p.cupboardLm),
      bedroomCupboardLm: nn(data.bedroomCupboardLm, p.bedroomCupboardLm ?? 0),
      cupboardLm: nn(data.kitchenCupboardLm ?? data.cupboardLm, p.cupboardLm),
      demolition: {
        ...prevDemo,
        demolish220WallM2: nn(data.demolish220WallM2, prevDemo.demolish220WallM2 ?? 0),
        demolish110WallM2: nn(data.demolish110WallM2, prevDemo.demolish110WallM2 ?? 0),
        breakthroughCount: cnt(data.breakthroughCount, prevDemo.breakthroughCount ?? 0),
        chipPlasterM2: nn(data.chipPlasterM2, prevDemo.chipPlasterM2 ?? 0),
        liftFloorTilesM2: nn(data.liftFloorTilesM2, prevDemo.liftFloorTilesM2 ?? 0),
        stripRoofM2: nn(data.stripRoofM2, prevDemo.stripRoofM2 ?? 0),
        stripCupboardsLm: nn(data.stripCupboardsLm, prevDemo.stripCupboardsLm ?? 0),
        stripSanitaryCount: cnt(data.stripSanitaryCount, prevDemo.stripSanitaryCount ?? 0),
        dustHoardingM: nn(data.dustHoardingM, prevDemo.dustHoardingM ?? 0),
        makeGoodReveals: bool(data.makeGoodReveals, prevDemo.makeGoodReveals ?? true),
      },
    };
  });

  setters.setEarthworks((p) => ({
    ...p,
    trenchLength: pos(data.trenchLength, perim),
    trenchWidth: pos(data.trenchWidth, p.trenchWidth),
    minDepth: pos(data.minDepth, p.minDepth),
    footingThickness: pos(data.footingThickness, p.footingThickness),
    slopePercent: nn(data.slopePercent, p.slopePercent),
  }));

  setters.setRebar((p) => ({
    ...p,
    mainBarType: pick(data.mainBarType, ["Y10", "Y12", "Y16"], p.mainBarType),
    mainBarCount: cnt(data.mainBarCount, p.mainBarCount),
    crossBarType: pick(data.crossBarType, ["R8", "R10", "Y10"], p.crossBarType),
    crossBarSpacingMm: pos(data.crossBarSpacingMm, p.crossBarSpacingMm),
  }));

  setters.setSurfaceBed((p) => ({
    ...p,
    slabThicknessMm: pos(data.slabThicknessMm, p.slabThicknessMm),
  }));

  setters.setStructural((p) => ({
    ...p,
    includeRingBeam: bool(data.includeRingBeam, p.includeRingBeam),
    columnCount: cnt(data.columnCount, p.columnCount),
    includeSuspendedSlab: bool(data.includeSuspendedSlab, p.includeSuspendedSlab),
  }));

  setters.setRoof((p) => ({
    ...p,
    roofStyle: pick(data.roofStyle, ["gable", "hip", "mono"], p.roofStyle),
    coveringType: pick(data.coveringType, ["ibr", "concreteTile", "klipLok"], p.coveringType),
    pitchDeg: pos(data.pitchDeg, p.pitchDeg),
    overhangM: nn(data.overhangM, p.overhangM),
    trussSpacingMm: pos(data.trussSpacingMm, p.trussSpacingMm),
  }));

  setters.setOpenings((p) => {
    const intDoors = doors.length > 0 ? intDoorsFromSched : cnt(data.internalDoorCount, p.internalDoorCount ?? 0);
    const extDoors = doors.length > 0 ? extDoorsFromSched : cnt(data.externalDoorCount ?? data.doorCount, p.externalDoorCount ?? p.doorCount);
    const winTotal = windowSchedule.length > 0 ? windowSchedule.reduce((s, r) => s + r.qty, 0) : cnt(data.windowCount, p.windowCount);
    return {
      ...p,
      internalDoorCount: intDoors,
      externalDoorCount: extDoors,
      doorCount: intDoors + extDoors,
      internalDoorType: pick(data.internalDoorType, ["hollowCore", "timber", "aluminium"], p.internalDoorType || "hollowCore"),
      externalDoorType: pick(data.externalDoorType, ["timber", "aluminium", "hollowCore"], p.externalDoorType || "timber"),
      windowCount: winTotal,
      windowSchedule: windowSchedule.length > 0 ? windowSchedule : null,
    };
  });

  setters.setPlumbing((p) => ({
    ...p,
    wetPoints: cnt(data.wetPoints, p.wetPoints),
    bathroomDrainPoints: cnt(data.bathroomDrainPoints, p.bathroomDrainPoints ?? 3),
    kitchenWetPoints: cnt(data.kitchenWetPoints, p.kitchenWetPoints ?? 2),
    kitchenDrainPoints: cnt(data.kitchenDrainPoints, p.kitchenDrainPoints ?? 2),
  }));

  setters.setSecondFix((p) => ({
    ...p,
    toilets: cnt(data.toilets, p.toilets),
    basins: cnt(data.basins, p.basins),
    showers: cnt(data.showers, p.showers),
    baths: cnt(data.baths, p.baths),
    kitchenSinks: cnt(data.kitchenSinks, p.kitchenSinks),
  }));

  setters.setFinishes((p) => ({
    ...p,
    externalPlasterType: pick(
      data.externalPlasterType,
      ["smooth", "bagged", "textured", "facebrick"],
      p.externalPlasterType || "smooth"
    ),
  }));

  setters.setExternalWorks((p) => ({
    ...p,
    pavingAreaM2: nn(data.pavingAreaM2, p.pavingAreaM2),
    boundaryWallLengthM: nn(data.boundaryWallLengthM, p.boundaryWallLengthM),
    poolType: pick(data.poolType, ["none", "concrete", "fibreglass"], p.poolType || "none"),
    poolLengthM: pos(data.poolLengthM, p.poolLengthM ?? 6),
    poolWidthM: pos(data.poolWidthM, p.poolWidthM ?? 3),
  }));
}
