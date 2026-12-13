export default function Stage7Form({
  externalWorks,
  onChangeExternalWorks,
}) {
  const updateE = (field, value) =>
    onChangeExternalWorks({ ...externalWorks, [field]: value });

  const poolType = externalWorks.poolType || "none";
  const hasPool = poolType !== "none";
  const landscapingTier = externalWorks.landscapingTier || "none";

  return (
    <section>
      <h2>External Works, Pool &amp; Landscaping</h2>

      <label>
        Apron / Driveway Paving (m²):{" "}
        <input
          type="number"
          min="0"
          step="5"
          style={{ width: 65 }}
          value={externalWorks.pavingAreaM2}
          onChange={(e) => updateE("pavingAreaM2", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Boundary Wall (m):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 65 }}
          value={externalWorks.boundaryWallLengthM}
          onChange={(e) => updateE("boundaryWallLengthM", +e.target.value || 0)}
        />
      </label>{" "}
      <select
        value={externalWorks.boundaryWallType}
        onChange={(e) => updateE("boundaryWallType", e.target.value)}
      >
        <option value="vibracrete">Precast Vibracrete</option>
        <option value="plasteredBrick">1.8m Plastered Brick</option>
        <option value="clearVu">ClearVu Security Fence</option>
        <option value="upvc">uPVC Fencing (e.g. Absolute Fencing)</option>
      </select>
      <br /><br />

      <label>
        Stormwater Drainage (m):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 60 }}
          value={externalWorks.stormwaterRunM}
          onChange={(e) => updateE("stormwaterRunM", +e.target.value || 0)}
        />
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={externalWorks.includeDrivewayGate}
          onChange={(e) => updateE("includeDrivewayGate", e.target.checked)}
        />{" "}
        Automated sliding driveway gate &amp; motor
      </label>

      <hr />

      <label>
        Swimming Pool:{" "}
        <select
          value={poolType}
          onChange={(e) => updateE("poolType", e.target.value)}
        >
          <option value="none">None</option>
          <option value="concrete">Concrete (Gunite &amp; Marbelite)</option>
          <option value="fibreglass">Fibreglass Pre-Moulded Shell</option>
        </select>
      </label>

      {hasPool && (
        <div style={{ marginTop: 10 }}>
          <label>
            L × W × Avg Depth (m):{" "}
            <input
              type="number"
              min="2"
              step="0.5"
              style={{ width: 55 }}
              value={externalWorks.poolLengthM ?? 6}
              onChange={(e) => updateE("poolLengthM", +e.target.value || 6)}
            />{" "}
            ×{" "}
            <input
              type="number"
              min="1.5"
              step="0.5"
              style={{ width: 55 }}
              value={externalWorks.poolWidthM ?? 3}
              onChange={(e) => updateE("poolWidthM", +e.target.value || 3)}
            />{" "}
            ×{" "}
            <input
              type="number"
              min="0.9"
              max="2.4"
              step="0.1"
              style={{ width: 55 }}
              value={externalWorks.poolAvgDepthM ?? 1.4}
              onChange={(e) => updateE("poolAvgDepthM", +e.target.value || 1.4)}
            />
          </label>
          <br />

          <label>
            <input
              type="checkbox"
              checked={externalWorks.includePoolCoping ?? true}
              onChange={(e) => updateE("includePoolCoping", e.target.checked)}
            />{" "}
            Bullnose coping tiles around perimeter
          </label>
          <br />

          <label>
            <input
              type="checkbox"
              checked={externalWorks.includePoolHeatPump ?? false}
              onChange={(e) => updateE("includePoolHeatPump", e.target.checked)}
            />{" "}
            Inverter pool heat pump
          </label>
        </div>
      )}

      <hr />

      <label>
        Landscaping Budget:{" "}
        <select
          value={landscapingTier}
          onChange={(e) => updateE("landscapingTier", e.target.value)}
        >
          <option value="none">None</option>
          <option value="waterwise">Option 1: Waterwise Fynbos &amp; Gravel (R405/m²)</option>
          <option value="lawnGarden">Option 2: Lawn, Beds &amp; Drip Irrigation (R630/m²)</option>
          <option value="architectural">Option 3: Full Design, Trees &amp; Auto Irrigation (R1 150/m²)</option>
        </select>
      </label>

      {landscapingTier !== "none" && (
        <div style={{ marginTop: 10 }}>
          <label>
            Landscaped Area (m²):{" "}
            <input
              type="number"
              min="5"
              step="5"
              style={{ width: 65 }}
              value={externalWorks.landscapingAreaM2 ?? 60}
              onChange={(e) => updateE("landscapingAreaM2", +e.target.value || 0)}
            />
          </label>
        </div>
      )}
    </section>
  );
}
