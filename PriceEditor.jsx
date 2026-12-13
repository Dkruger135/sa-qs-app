import { useEffect, useState } from "react";
import { DEFAULT_PRICES } from "../data/prices";
import { SA_REGIONS, applyRegionToPrices } from "../data/regions";
import { clearSavedPrices } from "../data/priceSync";

function scaleAllPrices(prices, factor, keyName = "") {
  const next = {};
  for (const [key, val] of Object.entries(prices)) {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      next[key] = scaleAllPrices(val, factor, key);
    } else if (typeof val === "number") {
      next[key] =
        keyName === "constructionRubbleDensityKgPerM3"
          ? val
          : +(val * factor).toFixed(2);
    } else {
      next[key] = val;
    }
  }
  return next;
}

export default function PriceEditor({ prices, onChange, regionId, onRegionChange }) {
  const [percentBump, setPercentBump] = useState(5);
  const [status, setStatus] = useState("");

  useEffect(() => {
    clearSavedPrices();
  }, []);

  useEffect(() => {
    function onDetected(e) {
      const nextId = e?.detail?.regionId;
      if (!nextId) return;
      onRegionChange(nextId);
      const { region, prices: regionalPrices } = applyRegionToPrices(DEFAULT_PRICES, nextId);
      onChange(regionalPrices);
      setStatus(`Auto-matched region: ${region.label} (${region.note}).`);
    }
    window.addEventListener("sa-region-detected", onDetected);
    return () => window.removeEventListener("sa-region-detected", onDetected);
  }, [onChange, onRegionChange]);

  function handleRegionChange(nextId) {
    onRegionChange(nextId);
    const { region, prices: regionalPrices } = applyRegionToPrices(DEFAULT_PRICES, nextId);
    onChange(regionalPrices);
    setStatus(`${region.label}: ${region.note}.`);
  }

  return (
    <section>
      <h2>Editable Shelf Prices &amp; SA Region (ZAR)</h2>

      <label style={{ display: "block", marginBottom: 8 }}>
        South African Region:{" "}
        <select
          value={regionId}
          onChange={(e) => handleRegionChange(e.target.value)}
          style={{ maxWidth: "100%", marginTop: 4 }}
        >
          {SA_REGIONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </label>

      <p style={{ fontSize: 12, color: "#555", marginTop: 0 }}>
        Session-only rates — resets to regional defaults on close or reload.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <input
          type="number"
          step="0.5"
          style={{ width: 58 }}
          value={percentBump}
          onChange={(e) => setPercentBump(+e.target.value || 0)}
        />
        <button
          type="button"
          onClick={() => {
            onChange(scaleAllPrices(prices, 1 + percentBump / 100));
            setStatus(`Adjusted all rates by ${percentBump}%.`);
          }}
        >
          Adjust All by %
        </button>
        <button
          type="button"
          onClick={() => {
            clearSavedPrices();
            const defaultRegion = SA_REGIONS[0];
            onRegionChange(defaultRegion.id);
            onChange(applyRegionToPrices(DEFAULT_PRICES, defaultRegion.id).prices);
            setStatus(`Reset to ${defaultRegion.label} regional defaults.`);
          }}
        >
          Reset
        </button>
      </div>

      {status && <p style={{ fontSize: 12, marginBottom: 0, marginTop: 8 }}>{status}</p>}
      <p style={{ fontSize: 12, color: "#555", marginBottom: 0 }}>
        Regional multipliers are broad budget allowances, not live supplier quotes. Replace
        applicable rates with current local quotations before relying on this estimate.
      </p>
    </section>
  );
}
