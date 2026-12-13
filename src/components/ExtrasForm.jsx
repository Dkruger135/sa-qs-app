export default function ExtrasForm({ extras, onChange }) {
  const update = (field, value) => onChange({ ...extras, [field]: value });
  const garageSize = extras.garageType || "none";
  const doorStyle = extras.garageDoorStyle || (garageSize === "none" ? "none" : "sectional");

  return (
    <section>
      <h2>Extras: UFH, Aircon, Solar &amp; Garage Door</h2>

      <label>
        Garage Size:{" "}
        <select
          value={garageSize}
          onChange={(e) => update("garageType", e.target.value)}
        >
          <option value="none">No Garage</option>
          <option value="single">Single (2.44 m opening)</option>
          <option value="double">Double (4.88 m opening)</option>
        </select>
      </label>
      <br /><br />

      <label>
        Garage Door Style:{" "}
        <select
          value={doorStyle}
          disabled={garageSize === "none"}
          onChange={(e) => update("garageDoorStyle", e.target.value)}
        >
          <option value="none">None</option>
          <option value="rollup">Roll-Up Steel</option>
          <option value="sectional">Sectional Aluzinc / Timber-Look</option>
          <option value="glassAlu">Frameless / Glass Aluminium</option>
        </select>
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          disabled={garageSize === "none" || doorStyle === "none"}
          checked={extras.includeGarageMotor ?? true}
          onChange={(e) => update("includeGarageMotor", e.target.checked)}
        />{" "}
        Automated garage motor &amp; battery backup
      </label>

      <hr />

      <label>
        Underfloor Heating:{" "}
        <select
          value={extras.underfloorHeatingType || "none"}
          onChange={(e) => update("underfloorHeatingType", e.target.value)}
        >
          <option value="none">None</option>
          <option value="electric">Electric Cable Mats</option>
          <option value="hydronic">Hydronic Water Pipe Loops</option>
        </select>
      </label>
      <br /><br />

      <label>
        Heated Floor Area (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 65 }}
          disabled={(extras.underfloorHeatingType || "none") === "none"}
          value={extras.underfloorAreaM2 ?? 0}
          onChange={(e) => update("underfloorAreaM2", +e.target.value || 0)}
        />
      </label>

      <hr />

      <label>
        Aircon Type:{" "}
        <select
          value={extras.airconType || "split12k"}
          onChange={(e) => update("airconType", e.target.value)}
        >
          <option value="split12k">12 000 BTU Inverter Split</option>
          <option value="split18k">18 000 BTU Inverter Split</option>
          <option value="ducted">Ducted Zone System</option>
        </select>
      </label>
      <br /><br />

      <label>
        Aircon Units:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={extras.airconUnits ?? 0}
          onChange={(e) => update("airconUnits", +e.target.value || 0)}
        />
      </label>

      <hr />

      <label>
        Solar &amp; Backup Package:{" "}
        <select
          value={extras.solarPackage || "none"}
          onChange={(e) => update("solarPackage", e.target.value)}
        >
          <option value="none">None</option>
          <option value="hybrid5kva">5 kVA Hybrid + 5 kWh + 6 Panels</option>
          <option value="hybrid8kva">8 kVA Hybrid + 10 kWh + 10 Panels</option>
          <option value="hybrid12kva">12 kVA 3-Phase + 15 kWh + 14 Panels</option>
        </select>
      </label>
    </section>
  );
}
