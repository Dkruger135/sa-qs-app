import { useEffect, useState } from "react";
import { RATE_CATALOG } from "../data/rateCatalog";
import { clearSavedPrices } from "../data/priceSync";

const GROUPS = ["All Categories", ...new Set(RATE_CATALOG.map((item) => item.group))];

function getRate(obj, path, fallback = 0) {
  const val = path.split(".").reduce((acc, part) => acc?.[part], obj);
  return val !== undefined ? val : fallback;
}

function setRate(obj, path, value) {
  const parts = path.split(".");
  const [key, ...remaining] = parts;
  if (remaining.length === 0) {
    return { ...obj, [key]: value };
  }
  return {
    ...obj,
    [key]: setRate(obj[key] || {}, remaining.join("."), value),
  };
}

export default function RateBookSection({ prices, onChange }) {
  const [open, setOpen] = useState(false);
  const [groupFilter, setGroupFilter] = useState("All Categories");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const handleExit = () => clearSavedPrices();
    window.addEventListener("pagehide", handleExit);
    window.addEventListener("beforeunload", handleExit);
    return () => {
      window.removeEventListener("pagehide", handleExit);
      window.removeEventListener("beforeunload", handleExit);
    };
  }, []);

  const q = search.trim().toLowerCase();
  const visible = RATE_CATALOG.filter((item) => {
    const matchesGroup = groupFilter === "All Categories" || item.group === groupFilter;
    const matchesText =
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.unit.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q);
    return matchesGroup && matchesText;
  });
  const rateColumnLabel = visible.some((item) => item.unit === "kg/m³")
    ? "Rate / assumption"
    : "Quoted Rate (ZAR)";

  function handleRateEdit(path, rawValue) {
    const next = setRate(prices, path, Math.max(0, Number(rawValue) || 0));
    onChange(next);
  }

  return (
    <section style={{ marginBottom: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <h2 style={{ margin: 0, border: "none", padding: 0 }}>
          Master Rate Sheet &amp; Quote Overrides ({RATE_CATALOG.length} Items — ZAR)
        </h2>
        <button type="button" onClick={() => setOpen((prev) => !prev)}>
          {open ? "Hide Rate Sheet" : "Override Item Prices"}
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 12, color: "#475569", marginTop: 0 }}>
            Changes recalculate totals immediately and reset to regional defaults when you close or reload.
          </p>
          <p style={{ fontSize: 12, color: "#475569", marginTop: 0 }}>
            Live supplier feeds are not connected. Use current local supplier quotations here;
            future Builders Hardware, BUCO and Dulux links will need approved data feeds and
            matching product, region, delivery and VAT details.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
            >
              {GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Search item (trap, tap, rail, hook, toilet, cement, sand, stone)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: "1 1 260px" }}
            />
          </div>

          <div style={{ maxHeight: 380, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: 6 }}>Trade Group</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Item</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Unit</th>
                  <th style={{ textAlign: "left", padding: 6 }}>{rateColumnLabel}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.key} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: 6, color: "#475569" }}>{item.group}</td>
                    <td style={{ padding: 6 }}>{item.label}</td>
                    <td style={{ padding: 6, color: "#475569" }}>{item.unit}</td>
                    <td style={{ padding: 6 }}>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        style={{ width: 95 }}
                        value={getRate(prices, item.key, item.fallback ?? 0)}
                        onChange={(e) => handleRateEdit(item.key, e.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
