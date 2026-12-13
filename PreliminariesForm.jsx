export default function PreliminariesForm({ preliminaries, onChange }) {
  const update = (field, value) => onChange({ ...preliminaries, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Stage 1: Site Prep & P&amp;Gs</h2>

      <label>
        Working Clearance Around Footprint (m):{" "}
        <input
          type="number"
          min="0"
          max="10"
          step="0.5"
          value={preliminaries.clearOverhangM}
          onChange={(e) => update("clearOverhangM", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Topsoil Strip Depth (mm):{" "}
        <input
          type="number"
          min="0"
          max="300"
          step="25"
          value={preliminaries.topsoilDepthMm}
          onChange={(e) => update("topsoilDepthMm", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Estimated Build Duration (months):{" "}
        <input
          type="number"
          min="1"
          max="24"
          step="1"
          value={preliminaries.buildMonths}
          onChange={(e) => update("buildMonths", +e.target.value || 1)}
        />
      </label>
      <br /><br />

      <label>
        <input
          type="checkbox"
          checked={preliminaries.includeSiteToilet}
          onChange={(e) => update("includeSiteToilet", e.target.checked)}
        />{" "}
        Portable site toilet hire
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={preliminaries.includeTempServices}
          onChange={(e) => update("includeTempServices", e.target.checked)}
        />{" "}
        Temporary water &amp; builder&apos;s power
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={preliminaries.includeSecurityFence}
          onChange={(e) => update("includeSecurityFence", e.target.checked)}
        />{" "}
        Temporary site perimeter fencing
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={preliminaries.includeCompliance}
          onChange={(e) => update("includeCompliance", e.target.checked)}
        />{" "}
        NHBRC &amp; municipal inspection allowance
      </label>
    </section>
  );
}
