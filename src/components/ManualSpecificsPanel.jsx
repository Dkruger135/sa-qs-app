import { useMemo, useState } from "react";

const INITIAL_SPECIFICS = {
  poolSizeM2: 24,
  poolFinish: "marbelite",
  garageDoorType: "sectional_automated",
  drivewayM2: 60,
  boundaryWallM: 60,
  electricFenceM: 60,
  landscapingLevel: "standard",
  soilClass: "H1",
};

function computeSuggestedEngineering(basics, specifics) {
  const houseSqm = Math.max(20, Number(basics?.houseSqm) || 160);
  const floors = Math.max(1, Math.round(Number(basics?.floors) || 1));
  const footprintM2 = Math.round(houseSqm / floors);
  const perimeterM = +(4 * Math.sqrt(footprintM2) * 1.15).toFixed(1);

  const isMulti = floors > 1;
  const isHeaving = specifics.soilClass === "H2" || specifics.soilClass === "H3";

  const footingWidthMm = isMulti ? 750 : isHeaving ? 650 : 600;
  const footingDepthMm = isMulti ? 300 : 250;
  const trenchDepthMm = isHeaving ? 900 : isMulti ? 750 : 600;
  const concreteGrade = isMulti ? "25 MPa" : "20 MPa";

  const footingBars = isMulti ? "4 × Y12 bottom + 2 × Y10 top" : "3 × Y12 bottom";
  const linkSpec = isMulti ? "R8 links @ 200 mm c/c" : "R8 links @ 300 mm c/c";
  const footingSteelKg = Math.round(perimeterM * (isMulti ? 9.5 : 5.2));

  const suspendedSlabM2 = isMulti ? Math.round(footprintM2 * (floors - 1)) : 0;
  const suspendedSteelKg = Math.round(suspendedSlabM2 * 14);
  const columnCount = isMulti ? Math.max(4, Math.ceil(footprintM2 / 22)) * (floors - 1) : 0;
  const beamLengthM = isMulti ? +(perimeterM * 0.65 * (floors - 1)).toFixed(1) : 0;

  return {
    footprintM2,
    perimeterM,
    floors,
    footingWidthMm,
    footingDepthMm,
    trenchDepthMm,
    concreteGrade,
    footingBars,
    linkSpec,
    footingSteelKg,
    suspendedSlabM2,
    suspendedSteelKg,
    columnCount,
    beamLengthM,
  };
}

export default function ManualSpecificsPanel({ basics, onSaveAndCalculate }) {
  const [spec, setSpec] = useState(INITIAL_SPECIFICS);

  const eng = useMemo(
    () => computeSuggestedEngineering(basics, spec),
    [basics, spec]
  );

  function updateField(key, value) {
    setSpec((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (onSaveAndCalculate) {
      onSaveAndCalculate({ specifics: spec, engineering: eng });
    }
  }

  return (
    <section>
      <h2>Steps 4 &amp; 5 — Specifics &amp; Auto-Suggested SA Engineering</h2>
      <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 0 }}>
        Adjust exterior and site specifics below. Indicative SANS / NHBRC foundations,
        steel, columns, and beams update automatically for {eng.floors} floor(s) — subject
        to registered structural engineer sign-off.
      </p>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
            gap: 10,
          }}
        >
          <label style={{ display: "grid", gap: 4 }}>
            Site Soil Class (NHBRC)
            <select
              value={spec.soilClass}
              onChange={(e) => updateField("soilClass", e.target.value)}
            >
              <option value="H1">H1 — Slight Heave / Firm</option>
              <option value="H2">H2 — Moderate Heave</option>
              <option value="H3">H3 — High Heave / Clay</option>
            </select>
          </label>

          {basics?.garageCars > 0 && (
            <label style={{ display: "grid", gap: 4 }}>
              Garage Door Type
              <select
                value={spec.garageDoorType}
                onChange={(e) => updateField("garageDoorType", e.target.value)}
              >
                <option value="sectional_automated">Sectional Automated (Aluzinc)</option>
                <option value="timber_slatted">Meranti / Timber Slatted</option>
                <option value="rollup_manual">Manual Roll-Up</option>
              </select>
            </label>
          )}

          {basics?.hasPool && (
            <>
              <label style={{ display: "grid", gap: 4 }}>
                Pool Size (m²)
                <input
                  type="number"
                  min="6"
                  max="120"
                  value={spec.poolSizeM2}
                  onChange={(e) =>
                    updateField("poolSizeM2", Math.max(0, +e.target.value || 0))
                  }
                />
              </label>

              <label style={{ display: "grid", gap: 4 }}>
                Pool Finish
                <select
                  value={spec.poolFinish}
                  onChange={(e) => updateField("poolFinish", e.target.value)}
                >
                  <option value="marbelite">Marbelite Plaster</option>
                  <option value="fibreglass">Pre-Moulded Fibreglass Shell</option>
                  <option value="mosaic_tile">Full Mosaic Tile</option>
                </select>
              </label>
            </>
          )}

          <label style={{ display: "grid", gap: 4 }}>
            Paved Driveway (m²)
            <input
              type="number"
              min="0"
              max="1000"
              value={spec.drivewayM2}
              onChange={(e) =>
                updateField("drivewayM2", Math.max(0, +e.target.value || 0))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Boundary Wall (m)
            <input
              type="number"
              min="0"
              max="500"
              value={spec.boundaryWallM}
              onChange={(e) =>
                updateField("boundaryWallM", Math.max(0, +e.target.value || 0))
              }
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            Electric Fencing (m)
            <input
              type="number"
              min="0"
              max="500"
              value={spec.electricFenceM}
              onChange={(e) =>
                updateField("electricFenceM", Math.max(0, +e.target.value || 0))
              }
            />
          </label>

          {basics?.hasLandscaping && (
            <label style={{ display: "grid", gap: 4 }}>
              Landscaping Scope
              <select
                value={spec.landscapingLevel}
                onChange={(e) => updateField("landscapingLevel", e.target.value)}
              >
                <option value="budget">Roll-On Lawn &amp; Gravel</option>
                <option value="standard">Lawn, Beds &amp; Manual Irrigation</option>
                <option value="luxury">Full Garden &amp; Auto Irrigation</option>
              </select>
            </label>
          )}
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: "var(--bg-subtle)",
            border: "1px solid var(--border-light)",
            fontSize: 12.5,
            display: "grid",
            gap: 4,
          }}
        >
          <strong style={{ color: "var(--accent)" }}>
            Auto-Suggested SA / NHBRC Structure ({eng.floors} floor(s), ~{eng.footprintM2} m² footprint)
          </strong>
          <div>
            Strip Footings: <strong>{eng.footingWidthMm} × {eng.footingDepthMm} mm</strong>{" "}
            ({eng.concreteGrade}) in <strong>{eng.trenchDepthMm} mm</strong> trench (~{eng.perimeterM} m run)
          </div>
          <div>
            Footing Steel: <strong>{eng.footingBars}</strong> with {eng.linkSpec} (~{eng.footingSteelKg} kg)
          </div>
          {eng.floors > 1 ? (
            <div>
              Upper Floor Structure: <strong>{eng.suspendedSlabM2} m²</strong> RC slab (~{eng.suspendedSteelKg} kg steel),{" "}
              <strong>{eng.columnCount} RC columns</strong> (230 × 230 mm, 4 × Y16),{" "}
              <strong>{eng.beamLengthM} m</strong> ring / transfer beams
            </div>
          ) : (
            <div style={{ color: "var(--text-muted)" }}>
              Single-storey build: 100 mm 25 MPa surface bed with Ref 193 mesh over 250 µm DPM.
            </div>
          )}
        </div>

        <div>
          <button type="submit">Save &amp; Calculate Full BOQ</button>
        </div>
      </form>
    </section>
  );
}
