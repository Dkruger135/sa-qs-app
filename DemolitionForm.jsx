export default function DemolitionForm({ demolition = {}, onChange }) {
  const update = (field, value) => onChange({ ...demolition, [field]: value });

  return (
    <section>
      <h2>Demolition, Break-Throughs &amp; Strip-Out</h2>

      <label>
        Rubble disposal method:{" "}
        <select
          value={demolition.rubbleRemovalMethod ?? "skip"}
          onChange={(e) => update("rubbleRemovalMethod", e.target.value)}
        >
          <option value="skip">6 m³ skip (hire and landfill)</option>
          <option value="cartAway">Cart-away and tipping by m³</option>
        </select>
      </label>
      <br /><br />

      <label>
        Demolish 220mm Brick Wall (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 62 }}
          value={demolition.demolish220WallM2 ?? 0}
          onChange={(e) => update("demolish220WallM2", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Demolish 110mm Wall (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 62 }}
          value={demolition.demolish110WallM2 ?? 0}
          onChange={(e) => update("demolish110WallM2", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Structural Break-Throughs (prop + beam):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={demolition.breakthroughCount ?? 0}
          onChange={(e) => update("breakthroughCount", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Chip Off Old Plaster (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 62 }}
          value={demolition.chipPlasterM2 ?? 0}
          onChange={(e) => update("chipPlasterM2", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Lift Tiles / Screed (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 62 }}
          value={demolition.liftFloorTilesM2 ?? 0}
          onChange={(e) => update("liftFloorTilesM2", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Strip Roof Covering (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 62 }}
          value={demolition.stripRoofM2 ?? 0}
          onChange={(e) => update("stripRoofM2", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Remove Cupboards (lm):{" "}
        <input
          type="number"
          min="0"
          step="0.5"
          style={{ width: 58 }}
          value={demolition.stripCupboardsLm ?? 0}
          onChange={(e) => update("stripCupboardsLm", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Old Sanitary Units:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={demolition.stripSanitaryCount ?? 0}
          onChange={(e) => update("stripSanitaryCount", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Temporary Dust Hoarding (m):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 58 }}
          value={demolition.dustHoardingM ?? 0}
          onChange={(e) => update("dustHoardingM", +e.target.value || 0)}
        />
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={demolition.makeGoodReveals ?? true}
          onChange={(e) => update("makeGoodReveals", e.target.checked)}
        />{" "}
        Make good plastered reveals &amp; thresholds
      </label>
    </section>
  );
}
