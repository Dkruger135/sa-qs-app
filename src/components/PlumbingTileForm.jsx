export default function PlumbingTileForm({
  plumbing,
  secondFix,
  onChangePlumbing,
  onChangeSecondFix,
}) {
  const updateP = (field, value) => onChangePlumbing({ ...plumbing, [field]: value });
  const updateS = (field, value) => onChangeSecondFix({ ...secondFix, [field]: value });

  return (
    <section>
      <h2>Kitchen &amp; Bathroom Plumbing, Taps &amp; Fittings</h2>

      <strong>Kitchen Plumbing, Sinks &amp; Taps</strong>
      <br />
      <label>
        Kitchen Wet Points:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={plumbing.kitchenWetPoints ?? 2}
          onChange={(e) => updateP("kitchenWetPoints", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Drain Points:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={plumbing.kitchenDrainPoints ?? 2}
          onChange={(e) => updateP("kitchenDrainPoints", +e.target.value || 0)}
        />
      </label>
      <br /><br />
      <label>
        Kitchen Sinks:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={secondFix.kitchenSinks ?? 1}
          onChange={(e) => updateS("kitchenSinks", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Kitchen Taps / Mixers:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={secondFix.kitchenTaps ?? 1}
          onChange={(e) => updateS("kitchenTaps", +e.target.value || 0)}
        />
      </label>

      <hr />

      <strong>Pipe Runs, Geyser &amp; Municipal Tie-In</strong>
      <br />
      <label>
        Bathroom Wet Points:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={plumbing.wetPoints ?? 4}
          onChange={(e) => updateP("wetPoints", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Bathroom Drain Points:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={plumbing.bathroomDrainPoints ?? 3}
          onChange={(e) => updateP("bathroomDrainPoints", +e.target.value || 0)}
        />
      </label>
      <br /><br />
      <label>
        Supply Run (m):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 58 }}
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
          style={{ width: 58 }}
          value={plumbing.drainRunM}
          onChange={(e) => updateP("drainRunM", +e.target.value || 0)}
        />
      </label>
      <br /><br />
      <label>
        Geyser:{" "}
        <select
          value={plumbing.geyserType}
          onChange={(e) => updateP("geyserType", e.target.value)}
        >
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

      <strong>Bathrooms: Sanitaryware, Taps &amp; Accessories</strong>
      <br />
      <label>
        Finish Tier:{" "}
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
        Toilets:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.toilets}
          onChange={(e) => updateS("toilets", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Basins:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.basins}
          onChange={(e) => updateS("basins", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Showers:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.showers}
          onChange={(e) => updateS("showers", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Baths:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.baths}
          onChange={(e) => updateS("baths", +e.target.value || 0)}
        />
      </label>
      <br /><br />
      <label>
        Bathroom Taps / Mixers:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 52 }}
          value={secondFix.bathroomTaps ?? 2}
          onChange={(e) => updateS("bathroomTaps", +e.target.value || 0)}
        />
      </label>
      <br /><br />
      <label>
        Towel Rails:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.towelRails ?? 2}
          onChange={(e) => updateS("towelRails", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Toilet Roll Holders:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.toiletRollHolders ?? 1}
          onChange={(e) => updateS("toiletRollHolders", +e.target.value || 0)}
        />
      </label>
      <br /><br />
      <label>
        Mirror / Soap Dish / Robe Hook Sets:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 48 }}
          value={secondFix.bathroomAccessorySets ?? 1}
          onChange={(e) => updateS("bathroomAccessorySets", +e.target.value || 0)}
        />
      </label>
    </section>
  );
}
