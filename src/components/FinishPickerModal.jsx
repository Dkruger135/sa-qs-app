import { useState } from "react";
import { formatZar } from "../data/prices";

export const FINISH_CATEGORY_IDS = [
  "bathroom_taps",
  "paint_interior",
  "paint_exterior",
  "flooring",
  "countertops",
  "doors_electrical",
];

const FINISH_CATEGORIES = [
  {
    id: "bathroom_taps",
    label: "Bathroom Fittings & Taps",
    unit: "per point",
    tiers: { budget: 1450, mid: 2950, luxury: 6400 },
    styles: ["Chrome / Silver", "Matte Black", "Brushed Gold"],
    swatches: [
      { name: "Polished Silver", hex: "#cbd5e1" },
      { name: "Matte Black", hex: "#1e242b" },
      { name: "Brushed Gold", hex: "#c8a45d" },
      { name: "Gunmetal Grey", hex: "#4b5563" },
    ],
  },
  {
    id: "paint_interior",
    label: "Interior Paint",
    unit: "per m²",
    tiers: { budget: 85, mid: 135, luxury: 210 },
    styles: ["Matt PVA", "Low-Sheen Acrylic", "Washable Silk"],
    swatches: [
      { name: "Warm Chalk", hex: "#f1ede4" },
      { name: "Soft Linen", hex: "#dfd6c7" },
      { name: "Pebble Grey", hex: "#b8bdc2" },
      { name: "Sage Mist", hex: "#9caf9c" },
    ],
  },
  {
    id: "paint_exterior",
    label: "Exterior Paint",
    unit: "per m²",
    tiers: { budget: 110, mid: 175, luxury: 265 },
    styles: ["Weatherguard Smooth", "Fine Textured Coat", "Elastomeric Shield"],
    swatches: [
      { name: "Coastal White", hex: "#ecebe6" },
      { name: "Karoo Sand", hex: "#c8b89d" },
      { name: "Storm Slate", hex: "#5f6b76" },
      { name: "Charcoal", hex: "#2c333a" },
    ],
  },
  {
    id: "flooring",
    label: "Flooring (Tile / Laminate / Carpet)",
    unit: "per m²",
    tiers: { budget: 320, mid: 560, luxury: 1050 },
    styles: ["Ceramic / Porcelain Tile", "AC4 / AC5 Laminate", "Plush Carpet"],
    swatches: [
      { name: "Travertine Beige", hex: "#d6c7b2" },
      { name: "Natural Oak", hex: "#b58b61" },
      { name: "Concrete Grey", hex: "#8e959c" },
      { name: "Smoked Walnut", hex: "#5c4636" },
    ],
  },
  {
    id: "countertops",
    label: "Cupboards & Countertops",
    unit: "per m",
    tiers: { budget: 3400, mid: 5900, luxury: 10800 },
    styles: ["Melamine + Formica", "Wrap Doors + Granite", "Duco + Engineered Quartz"],
    swatches: [
      { name: "Arctic White", hex: "#f3f4f6" },
      { name: "Calacatta Vein", hex: "#e2e0da" },
      { name: "Nordic Ash", hex: "#c5b39b" },
      { name: "Obsidian Stone", hex: "#262b31" },
    ],
  },
  {
    id: "doors_electrical",
    label: "Doors, Lights, Switches & Plugs",
    unit: "per item",
    tiers: { budget: 950, mid: 2100, luxury: 4600 },
    styles: ["Standard White", "Matte Black", "Brushed Silver / Gold"],
    swatches: [
      { name: "Crisp White", hex: "#f5f5f4" },
      { name: "Matte Black", hex: "#1b2026" },
      { name: "Brushed Silver", hex: "#bfc7d1" },
      { name: "Warm Brass", hex: "#bfa05a" },
    ],
  },
];

const TIER_LABELS = [
  { id: "budget", label: "Budget" },
  { id: "mid", label: "Mid-Range" },
  { id: "luxury", label: "Luxury" },
];

export default function FinishPickerModal({
  selections = {},
  onSaveSelection,
  onAllSaved,
}) {
  const [activeCatId, setActiveCatId] = useState(FINISH_CATEGORIES[0].id);
  const category =
    FINISH_CATEGORIES.find((c) => c.id === activeCatId) || FINISH_CATEGORIES[0];

  const saved = selections[category.id] || {};
  const [tier, setTier] = useState(saved.tier || "mid");
  const [style, setStyle] = useState(saved.style || category.styles[0]);
  const [swatch, setSwatch] = useState(saved.swatch || category.swatches[0]);

  const savedCount = FINISH_CATEGORIES.filter((c) => Boolean(selections[c.id])).length;

  function openCategory(cat) {
    const existing = selections[cat.id] || {};
    setActiveCatId(cat.id);
    setTier(existing.tier || "mid");
    setStyle(existing.style || cat.styles[0]);
    setSwatch(existing.swatch || cat.swatches[0]);
  }

  function pushLive(nextTier, nextStyle, nextSwatch) {
    if (!onSaveSelection) return;
    const payload = {
      label: category.label,
      tier: nextTier,
      style: nextStyle,
      swatch: nextSwatch,
      rateZar: category.tiers[nextTier],
      unit: category.unit,
    };
    const nextMap = { ...selections, [category.id]: payload };
    onSaveSelection(category.id, payload, nextMap);
    return nextMap;
  }

  function handleSaveAndNext() {
    const nextMap = pushLive(tier, style, swatch) || selections;
    const nextUnsaved = FINISH_CATEGORIES.find((c) => !nextMap[c.id]);
    if (nextUnsaved) {
      openCategory(nextUnsaved);
    } else if (onAllSaved) {
      onAllSaved(nextMap);
    }
  }

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Visual Finish &amp; Colour Picker</h2>
        <span style={{ fontSize: 12.5, color: "var(--accent)", fontWeight: 700 }}>
          {savedCount} / {FINISH_CATEGORIES.length} saved
        </span>
      </div>
      <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 4 }}>
        Changing any tier, style, or colour updates bricks, plaster, paint, flooring,
        cupboards, plumbing, and electrical rates live.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {FINISH_CATEGORIES.map((cat) => {
          const isDone = Boolean(selections[cat.id]);
          return (
            <button
              key={cat.id}
              type="button"
              className={`flow-tab${cat.id === category.id ? " active" : ""}`}
              onClick={() => openCategory(cat)}
            >
              {isDone ? "✓ " : ""}
              {cat.label}
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 10,
          marginBottom: 14,
        }}
      >
        {TIER_LABELS.map((item) => {
          const isPicked = tier === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTier(item.id);
                pushLive(item.id, style, swatch);
              }}
              style={{
                textAlign: "left",
                padding: 12,
                borderRadius: 12,
                background: "var(--bg-subtle)",
                color: "var(--text-main, #f3f6f9)",
                border: isPicked
                  ? "2px solid var(--accent)"
                  : "1px solid var(--border-light)",
              }}
            >
              <div style={{ fontWeight: 700, color: "var(--text-main, #f3f6f9)" }}>
                {item.label}
              </div>
              <div style={{ fontSize: 13, color: "var(--accent)", marginTop: 4 }}>
                {formatZar(category.tiers[item.id])} {category.unit}
              </div>
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        <div>
          <strong style={{ fontSize: 12.5 }}>Finish / Spec Style:</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
            {category.styles.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`flow-tab${style === opt ? " active" : ""}`}
                onClick={() => {
                  setStyle(opt);
                  pushLive(tier, opt, swatch);
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <strong style={{ fontSize: 12.5 }}>
            Colour Swatch: <span style={{ color: "var(--accent)" }}>{swatch.name}</span>
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 6 }}>
            {category.swatches.map((sw) => {
              const selected = swatch.name === sw.name;
              return (
                <button
                  key={sw.name}
                  type="button"
                  onClick={() => {
                    setSwatch(sw);
                    pushLive(tier, style, sw);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 10px",
                    borderRadius: 999,
                    background: "var(--bg-subtle)",
                    color: "var(--text-main, #f3f6f9)",
                    border: selected
                      ? "2px solid var(--accent)"
                      : "1px solid var(--border-light)",
                  }}
                >
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      background: sw.hex,
                      border: "1px solid rgba(255,255,255,0.28)",
                    }}
                  />
                  <span style={{ fontSize: 12, color: "var(--text-main, #f3f6f9)" }}>
                    {sw.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={handleSaveAndNext}>
            {savedCount === FINISH_CATEGORIES.length
              ? "Save & Continue to Engineering"
              : `Save ${category.label} & Next`}
          </button>
        </div>
      </div>
    </section>
  );
}
