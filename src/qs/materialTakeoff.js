import { estimateMaterialMassKgPerUnit } from "./materialWeights";

function valueOf(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function sum(...values) {
  return values.reduce((total, value) => total + valueOf(value), 0);
}

export function buildMaterialTakeoff(estimate, projectState = {}) {
  const rows = [];
  const rowByKey = new Map();
  const room = projectState.room || {};
  const finishes = projectState.finishes || {};
  const plumbingState = projectState.plumbing || {};
  const electricalState = projectState.electrical || {};
  const externalState = projectState.externalWorks || {};
  const projectType = projectState.projectType || "newBuild";
  const targetWastePercent = projectType === "newBuild" ? 5 : 0;

  function add(material, quantity, unit, usedIn, note = "", options = {}) {
    const amount = valueOf(quantity);
    if (amount <= 0) return;

    const isMaterial = options.isMaterial ?? !["allowance", "skip"].includes(unit);
    const existingWastePercent = Math.max(0, Number(options.existingWastePercent) || 0);
    const baseQuantity =
      isMaterial && existingWastePercent > 0
        ? amount / (1 + existingWastePercent / 100)
        : amount;
    const wastePercent = Math.max(0, targetWastePercent - existingWastePercent);
    const additionalWasteQuantity = isMaterial
      ? baseQuantity * (wastePercent / 100)
      : 0;
    const totalWasteQuantity = isMaterial
      ? baseQuantity * (Math.max(targetWastePercent, existingWastePercent) / 100)
      : 0;
    const massKgPerUnit =
      options.massKgPerUnit ?? estimateMaterialMassKgPerUnit(material, unit);
    const wasteMassKg =
      isMaterial && massKgPerUnit != null ? totalWasteQuantity * massKgPerUnit : null;

    const key = `${material}|${unit}`;
    const existing = rowByKey.get(key);
    if (existing) {
      existing.quantity += amount;
      existing.additionalWasteQuantity += additionalWasteQuantity;
      existing.totalWasteQuantity += totalWasteQuantity;
      if (wasteMassKg != null) {
        existing.estimatedWasteMassKg =
          (existing.estimatedWasteMassKg || 0) + wasteMassKg;
      } else if (isMaterial) {
        existing.weightEstimateIncomplete = true;
      }
      if (!existing.usedIn.includes(usedIn)) existing.usedIn.push(usedIn);
      if (note && !existing.notes.includes(note)) existing.notes.push(note);
      return;
    }

    const row = {
      material,
      quantity: amount,
      additionalWasteQuantity,
      totalWasteQuantity,
      procurementQuantity: amount + additionalWasteQuantity,
      estimatedWasteMassKg: wasteMassKg,
      isMaterial,
      weightEstimateIncomplete: isMaterial && massKgPerUnit == null,
      unit,
      usedIn: [usedIn],
      notes: note ? [note] : [],
    };
    rowByKey.set(key, row);
    rows.push(row);
  }

  const {
    demolition = {},
    earthworks = {},
    rebar = {},
    foundationWalls = {},
    surfaceBed = {},
    openings = {},
    wetWorks = {},
    structural = {},
    roofing = {},
    plumbing = {},
    electrical = {},
    plasterPaint = {},
    ceilings = {},
    flooring = {},
    cupboards = {},
    externalWorks = {},
    extras = {},
  } = estimate || {};

  add(
    "Cement 42.5N (50 kg bag)",
    sum(
      earthworks.cementBags,
      foundationWalls.cementBags,
      surfaceBed.cementBags,
      wetWorks.cementBags,
      structural.cementBags,
      plasterPaint.plasterCementBags
    ),
    "bag",
    "Footings, slab, walls, structural concrete and plaster",
    "",
    { existingWastePercent: 5 }
  );
  add(
    "Building / concrete sand",
    sum(
      earthworks.sandM3,
      foundationWalls.sandM3,
      surfaceBed.sandM3,
      surfaceBed.blindingSandM3,
      wetWorks.sandM3,
      structural.sandM3,
      plasterPaint.plasterSandM3,
      externalWorks.beddingSandM3
    ),
    "m³",
    "Concrete, mortar, plaster, blinding and paving bedding",
    "",
    { existingWastePercent: 5 }
  );
  add(
    "19 mm stone aggregate",
    sum(
      earthworks.stoneM3,
      foundationWalls.cavityStoneM3,
      surfaceBed.stoneM3,
      structural.stoneM3
    ),
    "m³",
    "Concrete mixes and optional foundation cavity infill",
    "",
    { existingWastePercent: 5 }
  );
  add("Hardcore / compacted sub-base", surfaceBed.hardcoreM3, "m³", "Under the surface bed");
  add(
    "Stock bricks",
    sum(foundationWalls.bricksNeeded, wetWorks.bricksNeeded),
    "each",
    "Substructure and superstructure walls",
    "Existing wall estimates include their built-in breakage allowances.",
    { existingWastePercent: 5 }
  );
  add(
    "Brickforce (20 m rolls)",
    sum(foundationWalls.brickforceRolls, wetWorks.brickforceRolls),
    "roll",
    "Reinforcement in brick courses"
  );
  add("Wall ties", wetWorks.wallTies, "each", "External cavity walls");
  add("DPC strip (30 m rolls)", foundationWalls.dpcRolls, "roll", "Top of substructure walls");
  add("DPC cavity tray", openings.dpcTrayM, "m", "Above external doors and windows");

  const schedule = Array.isArray(rebar.schedule) ? rebar.schedule : [];
  const scheduleMass = sum(...schedule.map((row) => row.massKg));
  const rebarWasteFactor =
    scheduleMass > 0 ? valueOf(rebar.totalMassKg) / scheduleMass : 1;
  const rebarByType = new Map();
  for (const row of schedule) {
    const type = row.typeSize || "Rebar";
    rebarByType.set(
      type,
      sum(rebarByType.get(type), valueOf(row.massKg) * rebarWasteFactor)
    );
  }
  for (const [type, massKg] of rebarByType) {
    add(
      `${type} reinforcing steel`,
      massKg,
      "kg",
      "Foundation reinforcement",
      "Includes the modelled 5% cutting allowance; refer to the bending schedule for bar cuts.",
      { existingWastePercent: 5 }
    );
  }
  add("Reinforcing tie wire", rebar.tieWireKg, "kg", "Foundation reinforcement", "", {
    existingWastePercent: 5,
  });
  add("Ref 193 welded mesh", surfaceBed.meshSheets, "sheet", "Surface bed reinforcement");
  add("250 micron damp-proof membrane", surfaceBed.dpmAreaM2, "m²", "Under the surface bed");
  add("Soil poisoning treatment", surfaceBed.soilPoisonAreaM2, "m²", "Under-slab treatment");
  add("Slab edge formwork", surfaceBed.edgeFormworkM, "m", "Surface bed perimeter");

  const doorTypes = {
    hollowCore: "Hollow-core internal door",
    timber: "Timber door",
    aluminium: "Aluminium door",
  };
  const internalDoorType = projectState.openings?.internalDoorType || "hollowCore";
  const externalDoorType =
    projectState.openings?.externalDoorType ||
    projectState.openings?.doorType ||
    "timber";
  add(
    doorTypes[internalDoorType] || "Internal door",
    openings.internalDoorCount,
    "each",
    "Internal openings"
  );
  add(
    doorTypes[externalDoorType] || "External door",
    openings.externalDoorCount,
    "each",
    "External openings"
  );

  const windowTypes = {
    aluminium: "Aluminium",
    doubleGlazed: "Double-glazed",
    steel: "Steel",
  };
  for (const window of openings.windowSchedule || []) {
    const type = windowTypes[window.type] || "Window";
    const size =
      window.label ||
      `${Math.round((Number(window.widthM) || 0) * 1000)} × ${Math.round((Number(window.heightM) || 0) * 1000)} mm`;
    add(`${type} window (${size})`, window.qty, "each", "Window schedule");
  }
  add("Door and window lintels", openings.totalLintelM, "m", "Above openings");
  add("Window sills", openings.totalSillM, "m", "Below windows");

  const roofTypes = {
    ibr: "IBR roof sheeting",
    concreteTile: "Concrete roof tiles",
    klipLok: "Klip-Lok roof sheeting",
  };
  const roofBaseArea = roofing.planAreaM2 * roofing.slopeFactor;
  const roofCoveringWastePercent =
    roofBaseArea > 0
      ? Math.max(0, ((roofing.roofAreaM2 / roofBaseArea) - 1) * 100)
      : 0;
  add(
    roofTypes[roofing.coveringType] || "Roof covering",
    roofing.roofAreaM2,
    "m²",
    "Roof covering, including modelled roof-area waste",
    "",
    { existingWastePercent: roofCoveringWastePercent }
  );
  add("Roof trusses", roofing.trussCount, "each", "Roof structure");
  add("Hurricane clips", roofing.hurricaneClips, "each", "Roof-to-wall connections");
  add("Hoop iron (30 m rolls)", roofing.hoopIronRolls, "roll", "Roof tie-down straps");
  add(
    roofing.isTile ? "Roof battens" : "Roof purlins",
    roofing.battenPurlinM,
    "m",
    "Roof covering support",
    "",
    { existingWastePercent: 5 }
  );
  add(
    "Roof underlay (50 m² rolls)",
    roofing.underlayRolls,
    "roll",
    "Below roof covering",
    "",
    { existingWastePercent: 10 }
  );
  add("Ridge / hip capping", roofing.ridgeM, "m", "Roof ridges");
  add("Roof fascia", roofing.fasciaM, "m", "Roof eaves");
  add("Bargeboards", roofing.bargeboardM, "m", "Roof gables");
  add("Rainwater gutters", roofing.gutterM, "m", "Roof eaves");
  add("Rainwater downpipes", roofing.downpipeCount, "each", "Roof drainage");

  add("PEX water pipe", plumbing.supplyM, "m", "Hot and cold-water supply runs");
  add("110 mm soil pipe (6 m lengths)", plumbing.soilPipes6m, "length", "Main soil drainage");
  add("50 mm waste pipe (6 m lengths)", plumbing.wastePipes6m, "length", "Fixture waste branches");
  add("Gulley traps", plumbing.gulleyCount, "each", "Wastewater drainage");
  add("Inspection eyes", plumbing.inspectionEyes, "each", "Drainage access");
  if (plumbingState.geyserType && plumbingState.geyserType !== "none") {
    add(
      `${plumbingState.geyserType === "solar" ? "Solar" : "Electric"} geyser`,
      1,
      "set",
      "Hot-water system",
      "Capacity and final specification are not set by the quick estimate."
    );
  }
  if (plumbingState.includeMunicipalConnection) {
    add("Municipal water connection", 1, "allowance", "Plumbing services");
  }

  add(
    "20 mm electrical conduit (4 m lengths)",
    electrical.conduitLengths4m,
    "length",
    "Electrical points",
    "",
    { existingWastePercent: 10 }
  );
  add("Twin-and-earth electrical cable", electrical.cableM, "m", "Electrical circuits", "", {
    existingWastePercent: 10,
  });
  if (electricalState.includeDbBoard) {
    add("Distribution board", 1, "set", "Electrical installation");
  }
  if (electricalState.includeCoc) {
    add("Electrical Certificate of Compliance", 1, "allowance", "Electrical sign-off");
  }

  add("Skim coat compound (25 kg bags)", plasterPaint.skimBags, "bag", "Internal wall finish");
  add("Primer", plasterPaint.primerLitres, "litre", "Internal and external walls");
  const interiorPaint = finishes.interiorPaintTier === "washableSheen" ? "Washable sheen" : "PVA";
  const exteriorPaint = finishes.exteriorPaintTier === "elastomeric" ? "Elastomeric" : "Acrylic";
  add(`${interiorPaint} interior paint`, plasterPaint.interiorPaintLitres, "litre", "Internal walls");
  add(`${exteriorPaint} exterior paint`, plasterPaint.exteriorPaintLitres, "litre", "External walls");
  add(
    "Wet-area waterproofing",
    finishes.wetAreaWaterproofM2,
    "m²",
    "Wet areas",
    "Product coverage depends on the selected waterproofing system."
  );

  add(
    "Gypsum ceiling boards (1.2 × 3.0 m)",
    ceilings.boards,
    "board",
    "Ceilings",
    "",
    { existingWastePercent: 10 }
  );
  add("38 × 38 mm ceiling brandering", ceilings.branderingM, "m", "Ceiling support");
  add(
    "Cornice (3 m lengths)",
    ceilings.corniceLengths,
    "length",
    "Ceiling perimeter",
    "",
    { existingWastePercent: 10 }
  );
  add("Glasswool insulation (12 m² rolls)", ceilings.insulationRolls, "roll", "Ceiling insulation");

  const floorTypes = {
    ceramic: "Ceramic floor tiles",
    porcelain: "Porcelain floor tiles",
    vinyl: "Vinyl flooring",
    screed: "Screed flooring",
  };
  add(
    floorTypes[room.floorFinish] || "Floor finish",
    flooring.tiledArea,
    "m²",
    "Floors",
    "Uses the modelled floor-finish area, including its trade-specific allowance.",
    { existingWastePercent: flooring.wastePercent }
  );
  add(
    "Tile adhesive (20 kg bags)",
    flooring.adhesiveBags,
    "bag",
    "Tiled floors",
    "",
    { existingWastePercent: flooring.wastePercent }
  );
  add("Tile grout", flooring.groutKg, "kg", "Tiled floors", "", {
    existingWastePercent: flooring.wastePercent,
  });
  add(
    "Floor screed (40 kg bags)",
    flooring.screedBags,
    "bag",
    "Floor preparation",
    `${flooring.screedThicknessMm} mm modeled thickness; verify the selected product's yield.`
  );
  add("Floor skirting", flooring.skirtingM, "m", "Room perimeter", "", {
    existingWastePercent: 5,
  });

  const cupboardTypes = {
    melamine: "Melamine cabinetry",
    wrapped: "Wrapped cabinetry",
    duco: "Duco cabinetry",
  };
  const countertopTypes = {
    postform: "Postform countertop",
    granite: "Granite countertop",
    quartz: "Quartz countertop",
  };
  add(
    cupboardTypes[room.cupboardTier] || "Cabinetry",
    cupboards.cupboardLm,
    "m",
    "Kitchen and bedroom cupboards"
  );
  add(
    countertopTypes[room.countertopType] || "Countertop",
    cupboards.countertopM2,
    "m²",
    "Kitchen worktops"
  );
  add("Countertop cut-outs", cupboards.cutouts, "each", "Kitchen sinks and fittings", "", {
    isMaterial: false,
  });

  const fixtureLines = [
    ["Toilet suites", "toilets"],
    ["Basins", "basins"],
    ["Showers", "showers"],
    ["Baths", "baths"],
    ["Kitchen sinks", "kitchenSinks"],
    ["Kitchen taps", "kitchenTaps"],
    ["Bathroom taps", "bathroomTaps"],
    ["Towel rails", "towelRails"],
    ["Toilet-roll holders", "toiletRollHolders"],
    ["Bathroom accessory sets", "bathroomAccessorySets"],
  ];
  for (const [label, key] of fixtureLines) {
    add(label, projectState.secondFix?.[key], "each", "Sanitaryware and second fix");
  }

  add("50 mm interlocking pavers", externalWorks.paverCount, "each", "Driveway and paving", "", {
    existingWastePercent: 5,
  });
  const boundaryTypes = {
    vibracrete: "Precast vibracrete boundary",
    plasteredBrick: "Plastered brick boundary wall",
    clearVu: "ClearVu boundary fence",
    upvc: "uPVC boundary fence",
  };
  if (externalState.boundaryWallType && externalState.boundaryWallType !== "none") {
    add(
      boundaryTypes[externalState.boundaryWallType] || "Boundary wall / fence",
      externalWorks.wallM,
      "m",
      "Property boundary"
    );
  }
  if (externalState.includeDrivewayGate) {
    add("Automated sliding driveway gate and motor", 1, "set", "Driveway access");
  }
  add("Stormwater drainage run", externalWorks.stormM, "m", "External drainage");
  if (externalWorks.poolType && externalWorks.poolType !== "none") {
    add(
      externalWorks.poolType === "fibreglass" ? "Fibreglass pool package" : "Concrete pool package",
      1,
      "allowance",
      "Swimming pool",
      "The pool allowance does not itemise concrete, reinforcement or pump-system components."
    );
    if (externalState.includePoolCoping ?? true) {
      add("Pool coping", externalWorks.poolPerimeterM, "m", "Pool perimeter");
    }
    if (externalState.includePoolHeatPump) {
      add("Pool heat pump", 1, "each", "Swimming pool");
    }
  }
  if (externalWorks.landscapingAreaM2 > 0) {
    add(
      externalWorks.landscapingLabel,
      externalWorks.landscapingAreaM2,
      "m²",
      "Garden finish",
      "Budget allowance; plant and irrigation component counts are not itemised."
    );
  }
  if (externalWorks.electricFenceEnabled) {
    add("Electric fence installation", externalWorks.electricFenceLengthM, "m", "Property security");
    add("Electric fence energizer", 1, "each", "Property security");
  }
  add("CCTV cameras", externalWorks.securityCameraCount, "each", "Property security");
  if (externalWorks.securityCameraCount > 0) {
    add("CCTV recorder / storage", 1, "set", "Property security");
  }

  const solarPackages = {
    hybrid5kva: { inverter: 5, battery: 5, panels: 6 },
    hybrid8kva: { inverter: 8, battery: 10, panels: 10 },
    hybrid12kva: { inverter: 12, battery: 15, panels: 14 },
  };
  const solar = solarPackages[extras.solarKey];
  if (solar) {
    add(`Solar hybrid inverter (${solar.inverter} kVA)`, 1, "each", "Solar and backup power");
    add("LiFePO4 battery storage", solar.battery, "kWh", "Solar and backup power");
    add("Solar PV panels", solar.panels, "each", "Solar and backup power");
  }
  if (extras.ufhAreaM2 > 0) {
    add(
      `${extras.ufhType === "hydronic" ? "Hydronic" : "Electric"} underfloor heating`,
      extras.ufhAreaM2,
      "m²",
      "Underfloor heating"
    );
    add("Underfloor heating thermostats", extras.ufhThermostats, "each", "Underfloor heating");
  }
  if (extras.airconUnits > 0) {
    add(
      `Air-conditioning units (${extras.airconType || "split12k"})`,
      extras.airconUnits,
      "each",
      "Cooling"
    );
  }
  if (extras.garageSize && extras.garageSize !== "none") {
    add(
      `${extras.garageDoorStyle || "sectional"} garage door (${extras.garageSize})`,
      1,
      "set",
      "Garage"
    );
    if (extras.includeGarageMotor) {
      add("Garage door motor", 1, "each", "Garage");
    }
  }

  if (projectState.preliminaries?.includeSecurityFence) {
    add(
      "Temporary site security fencing",
      estimate?.preliminaries?.settingOutPerimeterM,
      "m",
      "Site establishment"
    );
  }
  if (demolition.rubbleRemovalMethod === "cartAway") {
    add(
      "Rubble cart-away including 5% waste",
      demolition.rubbleRemovalM3,
      "m³",
      "Demolition waste removal",
      "",
      { isMaterial: false }
    );
  } else {
    add(
      "Rubble skips (6 m³)",
      demolition.skips6m3,
      "skip",
      "Demolition waste removal",
      "",
      { isMaterial: false }
    );
  }
  if (estimate?.constructionWaste?.skipCount > 0) {
    add(
      "New-build construction waste skips (4 m³)",
      estimate.constructionWaste.skipCount,
      "skip",
      "New-build waste disposal",
      "Skip count is based on estimated waste mass and assumed loose rubble density.",
      { isMaterial: false }
    );
  }

  return rows.map((row) => ({
    ...row,
    quantity: +row.quantity.toFixed(2),
    additionalWasteQuantity: +row.additionalWasteQuantity.toFixed(2),
    totalWasteQuantity: +row.totalWasteQuantity.toFixed(2),
    procurementQuantity: +(row.quantity + row.additionalWasteQuantity).toFixed(2),
    estimatedWasteMassKg:
      row.estimatedWasteMassKg == null ? null : +row.estimatedWasteMassKg.toFixed(2),
    isMaterial: row.isMaterial,
    weightEstimateIncomplete: row.weightEstimateIncomplete,
    usedIn: row.usedIn.join(", "),
    notes: [
      ...row.notes,
      ...(row.weightEstimateIncomplete
        ? ["Material mass is not fully modelled; estimated skip volume may be understated."]
        : []),
    ].join(" "),
  }));
}
