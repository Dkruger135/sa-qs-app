const STORAGE_KEY = "sa_qs_prices_v1";

function mergePrices(defaults, saved) {
  if (!saved || typeof saved !== "object") {
    return defaults;
  }

  const merged = { ...defaults };
  for (const [key, defaultVal] of Object.entries(defaults)) {
    const incoming = saved[key];
    if (
      defaultVal &&
      typeof defaultVal === "object" &&
      !Array.isArray(defaultVal)
    ) {
      merged[key] = {
        ...defaultVal,
        ...(incoming && typeof incoming === "object" ? incoming : {}),
      };
    } else if (Number.isFinite(Number(incoming)) && Number(incoming) >= 0) {
      merged[key] = Number(incoming);
    }
  }
  return merged;
}

export function loadSavedPrices(defaults) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { prices: defaults, updatedAt: null };
    }
    const parsed = JSON.parse(raw);
    return {
      prices: mergePrices(defaults, parsed.prices || parsed),
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return { prices: defaults, updatedAt: null };
  }
}

export function savePrices(prices) {
  const updatedAt = new Date().toISOString().slice(0, 10);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ updatedAt, prices }));
  } catch {
    // Ignore storage quota errors in private browsing
  }
  return updatedAt;
}

export function clearSavedPrices() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function downloadPricesJson(prices, updatedAt) {
  const payload = {
    updatedAt: updatedAt || new Date().toISOString().slice(0, 10),
    currency: "ZAR",
    prices,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sa-qs-prices-${payload.updatedAt}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function readPricesJsonFile(file, defaults) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        resolve({
          prices: mergePrices(defaults, parsed.prices || parsed),
          updatedAt: parsed.updatedAt || new Date().toISOString().slice(0, 10),
        });
      } catch {
        reject(new Error("That file is not valid JSON."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read price file."));
    reader.readAsText(file);
  });
}
