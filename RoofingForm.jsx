export default function RoofingForm({ roof, onChange }) {
  const update = (field, value) => onChange({ ...roof, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Stage 4: Roof Structure &amp; Covering</h2>

      <label>
        Roof Style:{" "}
        <select value={roof.roofStyle} onChange={(e) => update("roofStyle", e.target.value)}>
          <option value="gable">Double-Pitch Gable</option>
          <option value="hip">Hip Roof</option>
          <option value="mono">Mono-Pitch / Skillion</option>
        </select>
      </label>
      <br /><br />

      <label>
        Roof Covering:{" "}
        <select value={roof.coveringType} onChange={(e) => update("coveringType", e.target.value)}>
          <option value="ibr">IBR Chromadek Sheeting</option>
          <option value="concreteTile">Concrete Roof Tiles</option>
          <option value="klipLok">Klip-Lok Concealed Fix</option>
        </select>
      </label>
      <br /><br />

      <label>
        Pitch (°):{" "}
        <input
          type="number"
          min="3"
          max="45"
          step="1"
          style={{ width: 60 }}
          value={roof.pitchDeg}
          onChange={(e) => update("pitchDeg", +e.target.value || 15)}
        />
      </label>{" "}
      <label>
        Overhang (m):{" "}
        <input
          type="number"
          min="0"
          max="1.5"
          step="0.1"
          style={{ width: 60 }}
          value={roof.overhangM}
          onChange={(e) => update("overhangM", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Truss Spacing (mm):{" "}
        <select
          value={roof.trussSpacingMm}
          onChange={(e) => update("trussSpacingMm", +e.target.value || 1200)}
        >
          <option value={760}>760 mm (Heavy Tile / High Wind)</option>
          <option value={900}>900 mm (Standard Tile)</option>
          <option value={1200}>1200 mm (Sheeted Roof)</option>
        </select>
      </label>
      <br /><br />

      <label>
        <input
          type="checkbox"
          checked={roof.includeUnderlay}
          onChange={(e) => update("includeUnderlay", e.target.checked)}
        />{" "}
        Reflective foil underlay (50 m² rolls)
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={roof.includeGutters}
          onChange={(e) => update("includeGutters", e.target.checked)}
        />{" "}
        PVC gutters &amp; downpipes
      </label>
    </section>
  );
}
