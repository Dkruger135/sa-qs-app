export default function ElectricalTileForm({
  electrical,
  secondFix,
  onChangeElectrical,
  onChangeSecondFix,
}) {
  const updateE = (field, value) => onChangeElectrical({ ...electrical, [field]: value });
  const updateS = (field, value) => onChangeSecondFix({ ...secondFix, [field]: value });

  return (
    <section>
      <h2>Electrical Points &amp; Fittings</h2>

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
        Light Points:{" "}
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
      <br /><br />

      <label>
        Switches, Sockets &amp; Light Trim Tier:{" "}
        <select
          value={secondFix.finishTier}
          onChange={(e) => updateS("finishTier", e.target.value)}
        >
          <option value="budget">Budget Retail</option>
          <option value="mid">Mid-Range Standard</option>
          <option value="luxury">Luxury Designer</option>
        </select>
      </label>
      <br /><br />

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
