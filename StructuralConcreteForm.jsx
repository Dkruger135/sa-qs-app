export default function StructuralConcreteForm({ structural, onChange }) {
  const update = (field, value) => onChange({ ...structural, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Stage 3: Ring Beams, Columns &amp; Slabs</h2>

      <label>
        <input
          type="checkbox"
          checked={structural.includeRingBeam}
          onChange={(e) => update("includeRingBeam", e.target.checked)}
        />{" "}
        Include perimeter RC ring beam
      </label>
      <br /><br />

      <label>
        Ring Beam W × D (mm):{" "}
        <input
          type="number"
          min="110"
          step="10"
          style={{ width: 65 }}
          value={structural.ringBeamWidthMm}
          onChange={(e) => update("ringBeamWidthMm", +e.target.value || 220)}
          disabled={!structural.includeRingBeam}
        />{" "}
        ×{" "}
        <input
          type="number"
          min="150"
          step="25"
          style={{ width: 65 }}
          value={structural.ringBeamDepthMm}
          onChange={(e) => update("ringBeamDepthMm", +e.target.value || 250)}
          disabled={!structural.includeRingBeam}
        />
      </label>
      <br /><br />

      <label>
        RC Columns (count):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 60 }}
          value={structural.columnCount}
          onChange={(e) => update("columnCount", +e.target.value || 0)}
        />
      </label>{" "}
      <label>
        Size (mm):{" "}
        <input
          type="number"
          min="150"
          step="25"
          style={{ width: 65 }}
          value={structural.columnSizeMm}
          onChange={(e) => update("columnSizeMm", +e.target.value || 230)}
        />
      </label>
      <br /><br />

      <label>
        <input
          type="checkbox"
          checked={structural.includeSuspendedSlab}
          onChange={(e) => update("includeSuspendedSlab", e.target.checked)}
        />{" "}
        Include suspended first-floor slab
      </label>
      <br /><br />

      <label>
        Slab System:{" "}
        <select
          value={structural.suspendedSlabType}
          onChange={(e) => update("suspendedSlabType", e.target.value)}
          disabled={!structural.includeSuspendedSlab}
        >
          <option value="ribAndBlock">Rib &amp; Block (Precast)</option>
          <option value="inSitu">170mm In-Situ Reinforced Slab</option>
        </select>
      </label>
    </section>
  );
}
