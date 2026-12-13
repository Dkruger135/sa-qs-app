import { applyFullPlanData } from "./planMapper";

const GARAGE_AREA_M2 = {
  none: 0,
  single: 18, // Modern SA single garage: 3.0m x 6.0m
  double: 36, // Modern SA double garage: 6.0m x 6.0m
};

export function applyHousePreset(config, current, setters) {
  const mode = config.sizeMode === "area" ? "area" : "dims";
  const bedrooms = Math.max(0, Math.round(Number(config.bedrooms) || 0));
  const bathrooms = Math.max(0, Math.round(Number(config.bathrooms) || 0));
  const garageType = ["single", "double"].includes(config.garageType)
    ? config.garageType
    : "none";
  const storeys = config.storeys === "double" ? 2 : 1;

  const garageArea = GARAGE_AREA_M2[garageType];
  const rawLen = Math.max(0, Number(config.length) || 0);
  const rawWid = Math.max(0, Number(config.width) || 0);
  const rawArea = Math.max(0, Number(config.floorAreaM2) || 0);

  const enteredFootprintM2 = +(rawLen * rawWid).toFixed(1);
  const baseLivingArea =
    mode === "area"
      ? rawArea
      : +(enteredFootprintM2 * storeys).toFixed(1);
  const totalFloorAreaM2 = +(baseLivingArea + garageArea).toFixed(1);

  const requestedKitchens = Number(config.kitchens);
  const kitchenCount = Math.max(
    0,
    Math.round(
      Number.isFinite(requestedKitchens)
        ? requestedKitchens
        : baseLivingArea > 0
          ? 1
          : 0
    )
  );
  const requestedCupboardBedrooms = Number(config.cupboardBedrooms);
  const cupboardBedrooms = Math.min(
    bedrooms,
    Math.max(
      0,
      Math.round(
        Number.isFinite(requestedCupboardBedrooms)
          ? requestedCupboardBedrooms
          : bedrooms
      )
    )
  );

  if (totalFloorAreaM2 <= 0) {
    setters.setRoom((prev) => ({
      ...prev,
      length: 0,
      width: 0,
      wallHeight: 0,
      trueFloorAreaM2: 0,
      trueFootprintAreaM2: 0,
      trueExternalPerimeterM: 0,
      upperFloorAreaM2: 0,
      internalWallLengthM: 0,
      kitchenCupboardLm: 0,
      bedroomCupboardLm: 0,
      cupboardLm: 0,
      extras: { ...(prev.extras || {}), garageType: "none" },
    }));
    setters.setEarthworks((prev) => ({
      ...prev,
      trenchLength: 0,
      trenchWidth: 0,
      minDepth: 0,
      footingThickness: 0,
    }));
    setters.setRebar((prev) => ({ ...prev, enabled: false, mainBarCount: 0 }));
    setters.setFoundationWalls((prev) => ({ ...prev, plinthHeightAboveGround: 0 }));
    setters.setSurfaceBed((prev) => ({
      ...prev,
      hardcoreThicknessMm: 0,
      blindingThicknessMm: 0,
      slabThicknessMm: 0,
      includeMesh: false,
      includeSoilPoisoning: false,
      includeEdgeFormwork: false,
    }));
    setters.setOpenings((prev) => ({
      ...prev,
      internalDoorCount: 0,
      externalDoorCount: 0,
      doorCount: 0,
      windowCount: 0,
      windowSchedule: [],
    }));
    setters.setPlumbing((prev) => ({
      ...prev,
      wetPoints: 0,
      bathroomDrainPoints: 0,
      kitchenWetPoints: 0,
      kitchenDrainPoints: 0,
      supplyRunM: 0,
      drainRunM: 0,
      geyserType: "none",
      includeMunicipalConnection: false,
    }));
    setters.setElectrical((prev) => ({
      ...prev,
      plugPoints: 0,
      lightPoints: 0,
      stoveGeyserCircuits: 0,
      includeDbBoard: false,
      includeCoc: false,
    }));
    setters.setSecondFix((prev) => ({
      ...prev,
      toilets: 0,
      basins: 0,
      showers: 0,
      baths: 0,
      kitchenSinks: 0,
      kitchenTaps: 0,
      bathroomTaps: 0,
      towelRails: 0,
      toiletRollHolders: 0,
      bathroomAccessorySets: 0,
    }));
    return;
  }

  const groundLivingAreaM2 =
    mode === "dims"
      ? enteredFootprintM2
      : storeys === 2
        ? baseLivingArea / 2
        : baseLivingArea;
  const groundFootprintM2 = +(groundLivingAreaM2 + garageArea).toFixed(1);

  const length =
    mode === "dims" && rawLen > 0
      ? +rawLen.toFixed(1)
      : +Math.sqrt(groundFootprintM2 * 1.35).toFixed(1);
  const width =
    mode === "dims" && rawWid > 0
      ? +rawWid.toFixed(1)
      : +(groundFootprintM2 / length).toFixed(1);

  const garagePerimeterAllowanceM =
    garageType === "single" ? 6 : garageType === "double" ? 12 : 0;
  const perimeterM = +(
    2 * (length + width) +
    garagePerimeterAllowanceM
  ).toFixed(1);
  const internalWallLengthM = +(
    bedrooms * 6.5 +
    bathrooms * 4.5 +
    (baseLivingArea > 0 ? Math.max(4, Math.sqrt(baseLivingArea)) : 0) +
    Math.max(0, kitchenCount - 1) * 3 +
    (storeys === 2 ? 12 : 0)
  ).toFixed(1);

  const presetData = {
    floors: storeys,
    planShape: garageType === "none" ? "rectangle" : "l-shape",
    length,
    width,
    trueFloorAreaM2: totalFloorAreaM2,
    trueFootprintAreaM2: groundFootprintM2,
    trueExternalPerimeterM: perimeterM,
    upperFloorAreaM2:
      storeys === 2
        ? +(mode === "dims" ? enteredFootprintM2 : baseLivingArea / 2).toFixed(1)
        : 0,
    wallHeight: storeys === 2 ? 3.0 : 2.7,
    internalWallLengthM,
    trenchLength: perimeterM,
    trenchWidth: 0.6,
    minDepth: 0.6,
    footingThickness: 0.25,
    slabThicknessMm: 100,
    includeSuspendedSlab: storeys === 2,
    includeRingBeam: storeys === 2,
    internalDoorCount: bedrooms + bathrooms + (baseLivingArea > 0 ? 1 : 0),
    externalDoorCount: garageType === "none" ? 2 : 3,
    windowCount: bedrooms * 2 + bathrooms + (baseLivingArea > 0 ? 3 : 0),
    wetPoints: bathrooms * 3,
    bathroomDrainPoints: bathrooms * 3,
    kitchenWetPoints: kitchenCount * 2,
    kitchenDrainPoints: kitchenCount * 2,
    toilets: bathrooms,
    basins: bathrooms,
    showers: bathrooms,
    baths: bathrooms >= 2 ? 1 : 0,
    kitchenSinks: kitchenCount,
    kitchenCupboardLm:
      kitchenCount > 0
        ? +(kitchenCount * (3.5 + bedrooms * 0.6)).toFixed(1)
        : 0,
    bedroomCupboardLm: +(cupboardBedrooms * 2.4).toFixed(1),
  };

  applyFullPlanData(presetData, current, setters);

  // Turn on standard new-build substructure, roof, plumbing & electrical allowances
  setters.setPreliminaries((prev) => ({
    ...prev,
    clearOverhangM: prev.clearOverhangM || 2,
    topsoilDepthMm: prev.topsoilDepthMm || 150,
    buildMonths: prev.buildMonths || (storeys === 2 ? 9 : 6),
    includeSiteToilet: true,
    includeTempServices: true,
    includeSecurityFence: true,
    includeCompliance: true,
  }));
  setters.setRebar((prev) => ({
    ...prev,
    enabled: true,
    mainBarCount: prev.mainBarCount || 3,
  }));
  setters.setFoundationWalls((prev) => ({
    ...prev,
    plinthHeightAboveGround: prev.plinthHeightAboveGround || 0.3,
    fillCavity: true,
  }));
  setters.setSurfaceBed((prev) => ({
    ...prev,
    hardcoreThicknessMm: prev.hardcoreThicknessMm || 150,
    blindingThicknessMm: prev.blindingThicknessMm || 30,
    slabThicknessMm: prev.slabThicknessMm || 100,
    includeMesh: true,
    includeSoilPoisoning: true,
    includeEdgeFormwork: true,
  }));
  setters.setRoof((prev) => ({
    ...prev,
    overhangM: prev.overhangM || 0.4,
    includeUnderlay: true,
    includeGutters: true,
  }));
  setters.setPlumbing((prev) => ({
    ...prev,
    supplyRunM: +(perimeterM * 0.45).toFixed(1),
    drainRunM: +(perimeterM * 0.4).toFixed(1),
    geyserType: prev.geyserType === "none" ? "electric" : prev.geyserType,
    includeMunicipalConnection: true,
  }));
  setters.setElectrical((prev) => ({
    ...prev,
    plugPoints: Math.max(4, Math.round(totalFloorAreaM2 / 14)),
    lightPoints: Math.max(4, Math.round(totalFloorAreaM2 / 16)),
    stoveGeyserCircuits: 2,
    includeDbBoard: true,
    includeCoc: true,
  }));
  setters.setSecondFix((prev) => ({
    ...prev,
    kitchenTaps: kitchenCount,
    bathroomTaps: bathrooms * 2,
    towelRails: bathrooms,
    toiletRollHolders: bathrooms,
    bathroomAccessorySets: bathrooms,
  }));
  setters.setRoom((prev) => ({
    ...prev,
    extras: {
      ...(prev.extras || {}),
      garageType,
    },
  }));
}
