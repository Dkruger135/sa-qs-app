import { useState } from "react";

const INITIAL_BASICS = {
  houseSqm: 160,
  erfSqm: 500,
  bedrooms: 3,
  bathrooms: 2,
  kitchens: 1,
  floors: 1,
  garageCars: 2,
  hasPool: false,
  hasLandscaping: true,
  roofStyle: "pitched_tile",
  outsideTaps: 2,
  outsidePlugs: 2,
  hasSolar: false,
  airconUnits: 1,
};

export default function ManualBasicsForm({ initialValues, onNext }) {
  const [form, setForm] = useState(() => ({
    ...INITIAL_BASICS,
    ...(initialValues || {}),
  }));

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (onNext) onNext(form);
  }

  return (
    <section>
      <h2>Step 3 — House &amp; Erf Basics (Start from Scratch)</h2>
      <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 0 }}>
        Enter the main sizes and counts first. The next page lets you choose room finishes,
        specifics, and auto-suggested SA / NHBRC foundations and steel.
      </p>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: 10,
          }}
        >
          <label style={{ display: "grid", gap: 4 }}>
            House Floor Area (m²)
            <input
              type="number"
              min="20"
              max="2000"
              value={form.houseSqm}
              onChange={(e) => updateField("houseSqm", Math.max(0, +e.target.value || 0))}
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Total Erf Area (m²)
            <input
              type="number"
              min="50"
              max="50000"
              value={form.erfSqm}
              onChange={(e) => updateField("erfSqm", Math.max(0, +e.target.value || 0))}
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Floors / Storeys
            <input
              type="number"
              min="1"
              max="10"
              value={form.floors}
              onChange={(e) =>
                updateField("floors", Math.max(1, Math.round(+e.target.value || 1)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Bedrooms
            <input
              type="number"
              min="0"
              max="15"
              value={form.bedrooms}
              onChange={(e) =>
                updateField("bedrooms", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Bathrooms
            <input
              type="number"
              min="0"
              max="15"
              value={form.bathrooms}
              onChange={(e) =>
                updateField("bathrooms", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Kitchens
            <input
              type="number"
              min="0"
              max="6"
              value={form.kitchens}
              onChange={(e) =>
                updateField("kitchens", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Garage Bays
            <input
              type="number"
              min="0"
              max="8"
              value={form.garageCars}
              onChange={(e) =>
                updateField("garageCars", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Roofing Style
            <select
              value={form.roofStyle}
              onChange={(e) => updateField("roofStyle", e.target.value)}
            >
              <option value="pitched_tile">Pitched Concrete / Clay Tile</option>
              <option value="pitched_ibr">Pitched IBR / Chromadek Sheet</option>
              <option value="flat_slab">Flat Reinforced Concrete Slab</option>
              <option value="concealed_mono">Concealed Mono-Pitch</option>
            </select>
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Outside Taps
            <input
              type="number"
              min="0"
              max="20"
              value={form.outsideTaps}
              onChange={(e) =>
                updateField("outsideTaps", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Outside Weatherproof Plugs
            <input
              type="number"
              min="0"
              max="20"
              value={form.outsidePlugs}
              onChange={(e) =>
                updateField("outsidePlugs", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Aircon Units
            <input
              type="number"
              min="0"
              max="20"
              value={form.airconUnits}
              onChange={(e) =>
                updateField("airconUnits", Math.max(0, Math.round(+e.target.value || 0)))
              }
            />
          </label>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
          <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={form.hasPool}
              onChange={(e) => updateField("hasPool", e.target.checked)}
            />
            Swimming Pool
          </label>

          <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={form.hasLandscaping}
              onChange={(e) => updateField("hasLandscaping", e.target.checked)}
            />
            Landscaping
          </label>

          <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={form.hasSolar}
              onChange={(e) => updateField("hasSolar", e.target.checked)}
            />
            Solar &amp; Inverter Backup
          </label>
        </div>

        <div>
          <button type="submit">Continue to Specifics &amp; SA Engineering</button>
        </div>
      </form>
    </section>
  );
}
