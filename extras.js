const UFH_RATES = {
  none: { matPerM2: 0, labPerM2: 0 },
  electric: { matPerM2: 490, labPerM2: 185 },
  hydronic: { matPerM2: 780, labPerM2: 290 },
};

const AIRCON_RATES = {
  split12k: { mat: 9800, lab: 3400 },
  split18k: { mat: 14200, lab: 3900 },
  ducted: { mat: 38000, lab: 11500 },
};

const GARAGE_DOOR_RATES = {
  rollup: {
    single: { mat: 5800, lab: 1850 },
    double: { mat: 10900, lab: 2600 },
  },
  sectional: {
    single: { mat: 12400, lab: 2400 },
    double: { mat: 21800, lab: 3400 },
  },
  glassAlu: {
    single: { mat: 22500, lab: 3200 },
    double: { mat: 39500, lab: 4600 },
  },
};

export function calculateExtras(extras = {}, prices = {}) {
  const solar5k = prices.solar5kvaKit ?? 68000;
  const solarPackages = {
    none: { mat: 0, lab: 0, label: "None" },
    hybrid5kva: {
      mat: solar5k,
      lab: prices.solarInstallLabourByPackage?.hybrid5kva ?? 14500,
      label: "5 kVA Hybrid + 5 kWh LiFePO4 + 6 Panels",
    },
    hybrid8kva: {
      mat: prices.solar8kvaKit ?? 112000,
      lab: prices.solarInstallLabourByPackage?.hybrid8kva ?? 19500,
      label: "8 kVA Hybrid + 10 kWh LiFePO4 + 10 Panels",
    },
    hybrid12kva: {
      mat: prices.solar12kvaKit ?? 165000,
      lab: prices.solarInstallLabourByPackage?.hybrid12kva ?? 26000,
      label: "12 kVA 3-Phase + 15 kWh LiFePO4 + 14 Panels",
    },
  };

  const ufhType = extras.underfloorHeatingType || "none";
  const ufhAreaM2 = ufhType === "none" ? 0 : Math.max(0, Number(extras.underfloorAreaM2) || 0);
  const defaultUfhRate = UFH_RATES[ufhType] || UFH_RATES.none;
  const ufhBase =
    ufhType === "electric"
      ? {
          matPerM2: prices.ufhElectricPerM2 ?? defaultUfhRate.matPerM2,
          labPerM2: prices.ufhElectricLabourPerM2 ?? defaultUfhRate.labPerM2,
        }
      : ufhType === "hydronic"
        ? {
            matPerM2: prices.ufhHydronicPerM2 ?? defaultUfhRate.matPerM2,
            labPerM2: prices.ufhHydronicLabourPerM2 ?? defaultUfhRate.labPerM2,
          }
        : defaultUfhRate;
  const ufhThermostats = ufhAreaM2 > 0 ? Math.max(1, Math.ceil(ufhAreaM2 / 25)) : 0;

  const airconType = extras.airconType || "split12k";
  const airconUnits = Math.max(0, Math.round(Number(extras.airconUnits) || 0));
  const defaultAcRate = AIRCON_RATES[airconType] || AIRCON_RATES.split12k;
  const acBase = {
    mat:
      airconType === "split12k"
        ? prices.aircon12kEach ?? defaultAcRate.mat
        : airconType === "split18k"
          ? prices.aircon18kEach ?? defaultAcRate.mat
          : prices.airconDuctedEach ?? defaultAcRate.mat,
    lab: prices.airconInstallLabourByType?.[airconType] ?? defaultAcRate.lab,
  };

  const solarKey = extras.solarPackage || "none";
  const solar = solarPackages[solarKey] || solarPackages.none;

  const garageSize =
    extras.garageType === "single" || extras.garageType === "double"
      ? extras.garageType
      : "none";
  const doorStyle = extras.garageDoorStyle || (garageSize === "none" ? "none" : "sectional");
  const hasGarageDoor = garageSize !== "none" && doorStyle !== "none";
  const defaultDoorRate =
    GARAGE_DOOR_RATES[doorStyle]?.[garageSize] || GARAGE_DOOR_RATES.sectional.double;
  const doorRate = hasGarageDoor
    ? {
        mat:
          prices.garageDoorMaterialByStyle?.[doorStyle]?.[garageSize] ??
          defaultDoorRate.mat,
        lab:
          prices.garageDoorLabourByStyle?.[doorStyle]?.[garageSize] ??
          defaultDoorRate.lab,
      }
    : { mat: 0, lab: 0 };
  const includeMotor = hasGarageDoor && Boolean(extras.includeGarageMotor ?? true);
  const motorMat = includeMotor
    ? garageSize === "double"
      ? (prices.garageMotorDouble ?? 5900)
      : (prices.garageMotorSingle ?? 4600)
    : 0;
  const motorLab = includeMotor ? prices.garageMotorInstallLabour ?? 1650 : 0;

  const materialCost =
    ufhAreaM2 * ufhBase.matPerM2 +
    ufhThermostats * (prices.ufhThermostatEach ?? 1450) +
    airconUnits * acBase.mat +
    solar.mat +
    doorRate.mat +
    motorMat;

  const labourCost =
    ufhAreaM2 * ufhBase.labPerM2 +
    airconUnits * acBase.lab +
    solar.lab +
    doorRate.lab +
    motorLab;

  return {
    ufhType,
    ufhAreaM2,
    ufhThermostats,
    airconType,
    airconUnits,
    solarKey,
    solarLabel: solar.label,
    garageSize,
    garageDoorStyle: doorStyle,
    includeGarageMotor: includeMotor,
    materialCost,
    labourCost,
    totalCost: materialCost + labourCost,
  };
}
