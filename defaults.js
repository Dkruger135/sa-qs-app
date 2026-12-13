export const INITIAL_PRELIMINARIES = {
  clearOverhangM: 0,
  topsoilDepthMm: 0,
  buildMonths: 0,
  includeSiteToilet: false,
  includeTempServices: false,
  includeSecurityFence: false,
  includeCompliance: false,
};

export const INITIAL_EARTHWORKS = {
  trenchLength: 0,
  trenchWidth: 0,
  minDepth: 0,
  footingThickness: 0,
  slopePercent: 0,
  maxStepHeight: 0.3,
  bulkingFactor: 25,
  soilType: "medium",
};

export const INITIAL_REBAR = {
  enabled: false,
  mainBarType: "Y12",
  mainBarCount: 0,
  crossBarType: "R8",
  crossBarSpacingMm: 250,
  coverMm: 50,
};

export const INITIAL_FOUNDATION_WALLS = {
  wallType: "double",
  plinthHeightAboveGround: 0,
  brickforceEveryCourses: 3,
  fillCavity: false,
};

export const INITIAL_SURFACE_BED = {
  hardcoreThicknessMm: 0,
  blindingThicknessMm: 0,
  slabThicknessMm: 0,
  includeMesh: false,
  includeSoilPoisoning: false,
  includeEdgeFormwork: false,
};

export const INITIAL_OPENINGS = {
  doorCount: 0,
  internalDoorCount: 0,
  externalDoorCount: 0,
  doorWidthM: 0.9,
  doorHeightM: 2.1,
  doorType: "timber",
  internalDoorType: "hollowCore",
  externalDoorType: "timber",
  windowCount: 0,
  windowSchedule: [],
  windowWidthM: 1.2,
  windowHeightM: 1.2,
  windowType: "aluminium",
};

export const INITIAL_STRUCTURAL = {
  includeRingBeam: false,
  ringBeamWidthMm: 220,
  ringBeamDepthMm: 250,
  columnCount: 0,
  columnSizeMm: 230,
  includeSuspendedSlab: false,
  suspendedSlabType: "ribAndBlock",
};

export const INITIAL_ROOF = {
  roofStyle: "gable",
  coveringType: "ibr",
  pitchDeg: 20,
  overhangM: 0,
  trussSpacingMm: 1200,
  includeUnderlay: false,
  includeGutters: false,
};

export const INITIAL_PLUMBING = {
  wetPoints: 0,
  bathroomDrainPoints: 0,
  kitchenWetPoints: 0,
  kitchenDrainPoints: 0,
  supplyRunM: 0,
  drainRunM: 0,
  geyserType: "none",
  includeMunicipalConnection: false,
};

export const INITIAL_ELECTRICAL = {
  plugPoints: 0,
  lightPoints: 0,
  stoveGeyserCircuits: 0,
  includeDbBoard: false,
  includeCoc: false,
};

export const INITIAL_FINISHES = {
  includeSkimCoat: false,
  includeCeilingInsulation: false,
  wetAreaWaterproofM2: 0,
  externalPlasterType: "smooth",
  interiorPaintTier: "pva",
  exteriorPaintTier: "acrylic",
};

export const INITIAL_SECOND_FIX = {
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
  finishTier: "mid",
};

export const INITIAL_EXTERNAL_WORKS = {
  pavingAreaM2: 0,
  boundaryWallLengthM: 0,
  boundaryWallType: "plasteredBrick",
  includeDrivewayGate: false,
  stormwaterRunM: 0,
  poolType: "none",
  landscapingTier: "none",
  landscapingAreaM2: 0,
  electricFenceEnabled: false,
  electricFenceLengthM: 0,
  securityCameraCount: 0,
};

export const INITIAL_ROOM = {
  length: 0,
  width: 0,
  wallHeight: 0,
  internalWallLengthM: 0,
  wallType: "double",
  floorFinish: "porcelain",
  screedThicknessMm: 25,
  cupboardLm: 0,
  kitchenCupboardLm: 0,
  bedroomCupboardLm: 0,
  cupboardTier: "melamine",
  countertopType: "quartz",
  roofType: "ibr",
};
