export const SA_REGIONS = [
  {
    id: "wc-metro",
    label: "Western Cape — Cape Town / Helderberg (Coastal Turnkey)",
    factor: 1.85,
    coastal: true,
    note: "Turnkey contractor baseline + coastal corrosion & wind allowance",
  },
  {
    id: "wc-garden",
    label: "Western Cape — Garden Route / Overberg (Coastal Turnkey)",
    factor: 1.92,
    coastal: true,
    note: "Turnkey coastal rate + higher haulage",
  },
  {
    id: "wc-inland",
    label: "Western Cape — Winelands / Karoo (Inland Turnkey)",
    factor: 1.8,
    coastal: false,
    note: "Turnkey inland rate + moderate haulage",
  },
  {
    id: "gp",
    label: "Gauteng — Joburg / Pretoria (Inland Turnkey)",
    factor: 1.65,
    coastal: false,
    note: "Competitive inland turnkey contractor rates",
  },
  {
    id: "kzn-coast",
    label: "KwaZulu-Natal — Durban / Ballito (Coastal Turnkey)",
    factor: 1.75,
    coastal: true,
    note: "Subtropical coastal turnkey spec",
  },
  {
    id: "kzn-inland",
    label: "KwaZulu-Natal — Midlands / Pietermaritzburg (Inland Turnkey)",
    factor: 1.62,
    coastal: false,
    note: "Inland turnkey contractor rates",
  },
  {
    id: "ec-coast",
    label: "Eastern Cape — Gqeberha / East London (Coastal Turnkey)",
    factor: 1.7,
    coastal: true,
    note: "Coastal wind & salt-spray turnkey allowance",
  },
  {
    id: "fs-nw-lp-mp",
    label: "Free State / North West / Limpopo / Mpumalanga (Inland Turnkey)",
    factor: 1.58,
    coastal: false,
    note: "Inland turnkey baseline (check delivery distance on remote plots)",
  },
  {
    id: "nc",
    label: "Northern Cape — Kimberley / Upington (Inland Turnkey)",
    factor: 1.88,
    coastal: false,
    note: "Turnkey rate + remote delivery allowance",
  },
];

const COASTAL_KEYS = new Set([
  "wallTieEach",
  "hurricaneClipEach",
  "trussSupplyPerPlanM2",
  "battenPerM",
  "purlinPerM",
  "windowM2ByType",
  "doorUnitByType",
]);

export function detectRegionId(label = "", lat = null, lng = null) {
  const text = String(label || "").toLowerCase();

  if (/gauteng|johannesburg|joburg|sandton|randburg|roodepoort|midrand|centurion|pretoria|tshwane|ekurhuleni|kempton|boksburg|benoni|soweto/.test(text)) {
    return "gp";
  }
  if (/durban|umhlanga|ballito|kwadukuza|amanzimtoti|margate|port shepstone|richards bay|ethekwini/.test(text)) {
    return "kzn-coast";
  }
  if (/kwazulu|pietermaritzburg|howick|hilton|ladysmith|newcastle|midlands/.test(text)) {
    return "kzn-inland";
  }
  if (/gqeberha|port elizabeth|east london|jeffreys bay|port alfred|eastern cape|buffalo city|nelson mandela bay/.test(text)) {
    return "ec-coast";
  }
  if (/northern cape|kimberley|upington|springbok|kuruman|de aar/.test(text)) {
    return "nc";
  }
  if (/free state|bloemfontein|welkom|north west|rustenburg|potchefstroom|klerksdorp|limpopo|polokwane|tzaneen|mpumalanga|mbombela|nelspruit|witbank|emalahleni/.test(text)) {
    return "fs-nw-lp-mp";
  }
  if (/george|knysna|plettenberg|mossel bay|hermanus|overberg|bredasdorp|swellendam|garden route/.test(text)) {
    return "wc-garden";
  }
  if (/stellenbosch|paarl|franschhoek|worcester|robertson|beaufort west|winelands|karoo|ceres/.test(text)) {
    return "wc-inland";
  }
  if (/cape town|somerset west|strand|gordon|helderberg|bellville|durbanville|milnerton|fish hoek|muizenberg|western cape/.test(text)) {
    return "wc-metro";
  }

  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    if (lat > -26.8 && lat < -25.4 && lng > 27.4 && lng < 28.6) return "gp";
    if (lat <= -33.2 && lng < 19.2) return "wc-metro";
    if (lat <= -33.2 && lng >= 19.2 && lng < 23.8) return "wc-garden";
    if (lat <= -32.2 && lng >= 23.8 && lng < 28.5) return "ec-coast";
    if (lat > -31.2 && lat < -28.5 && lng > 30.2) return "kzn-coast";
  }

  return "wc-metro";
}

export function applyRegionToPrices(basePrices, regionId) {
  const region = SA_REGIONS.find((r) => r.id === regionId) || SA_REGIONS[0];

  function scaleNode(node, keyName) {
    if (keyName === "constructionRubbleDensityKgPerM3") return node;
    const coastalBoost = region.coastal && COASTAL_KEYS.has(keyName) ? 1.08 : 1.0;
    const mult = region.factor * coastalBoost;

    if (node && typeof node === "object" && !Array.isArray(node)) {
      const out = {};
      for (const [k, v] of Object.entries(node)) {
        out[k] = scaleNode(v, keyName || k);
      }
      return out;
    }
    if (typeof node === "number") {
      return +(node * mult).toFixed(2);
    }
    return node;
  }

  return {
    region,
    prices: scaleNode(basePrices, ""),
  };
}
