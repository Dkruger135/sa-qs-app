export default function ServicesForm({
  plumbing,
  electrical,
  onChangePlumbing,
  onChangeElectrical,
}) {
  const updateP = (field, value) => onChangePlumbing({ ...plumbing, [field]: value });
  const updateE = (field, value) => onChangeElectrical({ ...electrical, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Stage 5: First Fix (Plumbing &amp; Electrical)</h2>

      <label>
        Wet Points (basin/WC/shower/sink):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 60 }}
          value={plumbing.wetPoints}
          onChange={(e) => updateP("wetPoints", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Supply Run (m):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 60 }}
          value={plumbing.supplyRunM}
          onChange={(e) => updateP("supplyRunM", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Drain Run (m):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 60 }}
          value={plumbing.drainRunM}
          onChange={(e) => updateP("drainRunM", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Geyser:{" "}
        <select value={plumbing.geyserType} onChange={(e) => updateP("geyserType", e.target.value)}>
          <option value="electric">150L Electric (incl. tray &amp; valves)</option>
          <option value="solar">200L Solar / Heat-Pump System</option>
          <option value="none">None / Existing</option>
        </select>
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={plumbing.includeMunicipalConnection}
          onChange={(e) => updateP("includeMunicipalConnection", e.target.checked)}
        />{" "}
        Municipal water &amp; sewer tie-in
      </label>

      <hr />

      <label>
        Plug Points:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={electrical.plugPoints}
          onChange={(e) => updateE("plugPoints", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Lights:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={electrical.lightPoints}
          onChange={(e) => updateE("lightPoints", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Stove / Geyser Circuits:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={electrical.stoveGeyserCircuits}
          onChange={(e) => updateE("stoveGeyserCircuits", +e.target.value || 0)}
        />
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={electrical.includeDbBoard}
          onChange={(e) => updateE("includeDbBoard", e.target.checked)}
        />{" "}
        DB board, earth leakage &amp; earth spike
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={electrical.includeCoc}
          onChange={(e) => updateE("includeCoc", e.target.checked)}
        />{" "}
        Electrical CoC inspection
      </label>
    </section>
  );
}
