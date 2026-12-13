export default function RebarForm({ rebar, onChange }) {
  const update = (field, value) => onChange({ ...rebar, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Foundation Steel & Rebar</h2>

      <label>
        <input
          type="checkbox"
          checked={rebar.enabled}
          onChange={(e) => update("enabled", e.target.checked)}
        />{" "}
        Include reinforced strip footing steel
      </label>
      <br /><br />

      <label>
        Main Longitudinal Bar:{" "}
        <select
          value={rebar.mainBarType}
          onChange={(e) => update("mainBarType", e.target.value)}
          disabled={!rebar.enabled}
        >
          <option value="Y10">Y10 (10mm High-Yield)</option>
          <option value="Y12">Y12 (12mm High-Yield)</option>
          <option value="Y16">Y16 (16mm High-Yield)</option>
        </select>
      </label>
      <br /><br />

      <label>
        Number of Main Bars:{" "}
        <input
          type="number"
          min="2"
          max="8"
          step="1"
          value={rebar.mainBarCount}
          onChange={(e) => update("mainBarCount", +e.target.value || 3)}
          disabled={!rebar.enabled}
        />
      </label>
      <br /><br />

      <label>
        Cross / U-Bar Size:{" "}
        <select
          value={rebar.crossBarType}
          onChange={(e) => update("crossBarType", e.target.value)}
          disabled={!rebar.enabled}
        >
          <option value="R8">R8 (8mm Mild Steel)</option>
          <option value="R10">R10 (10mm Mild Steel)</option>
          <option value="Y10">Y10 (10mm High-Yield)</option>
        </select>
      </label>
      <br /><br />

      <label>
        Cross Bar Spacing (mm):{" "}
        <input
          type="number"
          min="100"
          max="450"
          step="25"
          value={rebar.crossBarSpacingMm}
          onChange={(e) => update("crossBarSpacingMm", +e.target.value || 250)}
          disabled={!rebar.enabled}
        />
      </label>
      <br /><br />

      <label>
        Concrete Cover (mm):{" "}
        <input
          type="number"
          min="40"
          max="75"
          step="5"
          value={rebar.coverMm}
          onChange={(e) => update("coverMm", +e.target.value || 50)}
          disabled={!rebar.enabled}
        />
      </label>
    </section>
  );
}
