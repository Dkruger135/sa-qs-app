export default function EarthworksForm({ earthworks, onChange }) {
  const update = (field, value) => onChange({ ...earthworks, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Earthworks & Stepped Foundation</h2>

      <label>
        Total Trench Run Length (m):{" "}
        <input
          type="number"
          min="1"
          step="0.5"
          value={earthworks.trenchLength}
          onChange={(e) => update("trenchLength", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Trench / Footing Width (m):{" "}
        <input
          type="number"
          min="0.3"
          step="0.05"
          value={earthworks.trenchWidth}
          onChange={(e) => update("trenchWidth", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Minimum Depth on Low Side (m):{" "}
        <input
          type="number"
          min="0.3"
          step="0.05"
          value={earthworks.minDepth}
          onChange={(e) => update("minDepth", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Concrete Footing Thickness (m):{" "}
        <input
          type="number"
          min="0.15"
          step="0.05"
          value={earthworks.footingThickness}
          onChange={(e) => update("footingThickness", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Ground Slope (%):{" "}
        <input
          type="number"
          min="0"
          max="45"
          step="0.5"
          value={earthworks.slopePercent}
          onChange={(e) => update("slopePercent", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Max Step Height (m):{" "}
        <input
          type="number"
          min="0.15"
          max="0.6"
          step="0.05"
          value={earthworks.maxStepHeight}
          onChange={(e) => update("maxStepHeight", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Soil Bulking (%):{" "}
        <input
          type="number"
          min="0"
          max="50"
          step="1"
          value={earthworks.bulkingFactor}
          onChange={(e) => update("bulkingFactor", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Ground / Soil Condition:{" "}
        <select
          value={earthworks.soilType}
          onChange={(e) => update("soilType", e.target.value)}
        >
          <option value="soft">Soft / Sandy (2.5 m³/day)</option>
          <option value="medium">Medium / Firm Clay (1.6 m³/day)</option>
          <option value="hard">Hard / Pickable Shale (0.9 m³/day)</option>
        </select>
      </label>
    </section>
  );
}
