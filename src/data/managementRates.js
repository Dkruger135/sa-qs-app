import { SA_REGIONS } from "./regions";

const STORAGE_KEY = "qsi_management_rates_v1";

export function emptyManagementRates() {
  return Object.fromEntries(
    SA_REGIONS.map((region) => [
      region.id,
      {
        siteManagerPct: null,
        projectManagerPct: null,
        source: "",
        verifiedOn: "",
      },
    ])
  );
}

function validPercent(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100
    ? parsed
    : null;
}

function normalizeManagementRates(value) {
  const empty = emptyManagementRates();
  for (const region of SA_REGIONS) {
    const saved = value?.[region.id];
    if (!saved || typeof saved !== "object") continue;
    empty[region.id] = {
      siteManagerPct: validPercent(saved.siteManagerPct),
      projectManagerPct: validPercent(saved.projectManagerPct),
      source: typeof saved.source === "string" ? saved.source : "",
      verifiedOn: typeof saved.verifiedOn === "string" ? saved.verifiedOn : "",
    };
  }
  return empty;
}

export function loadManagementRates() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeManagementRates(JSON.parse(raw)) : emptyManagementRates();
  } catch {
    return emptyManagementRates();
  }
}

export function saveManagementRates(rates) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(normalizeManagementRates(rates))
    );
    return true;
  } catch {
    return false;
  }
}
