import { formatZar } from "../data/prices";

export default function BendingSchedule({ rebar }) {
  if (!rebar?.enabled || !rebar.schedule?.length) {
    return null;
  }

  return (
    <section>
      <h2>Steel Bending Schedule (SANS 282 Format)</h2>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border-strong)", textAlign: "left" }}>
              <th style={{ padding: 6 }}>Mark</th>
              <th style={{ padding: 6 }}>Member</th>
              <th style={{ padding: 6 }}>Type &amp; Size</th>
              <th style={{ padding: 6 }}>Shape Code</th>
              <th style={{ padding: 6 }}>Qty</th>
              <th style={{ padding: 6 }}>Cut Length (m)</th>
              <th style={{ padding: 6 }}>Bending Dimensions</th>
              <th style={{ padding: 6 }}>Mass (kg)</th>
            </tr>
          </thead>
          <tbody>
            {rebar.schedule.map((row) => (
              <tr key={row.barMark} style={{ borderBottom: "1px solid var(--border-light)" }}>
                <td style={{ padding: 6 }}>{row.barMark}</td>
                <td style={{ padding: 6 }}>{row.member}</td>
                <td style={{ padding: 6 }}>{row.typeSize}</td>
                <td style={{ padding: 6 }}>{row.shapeCode}</td>
                <td style={{ padding: 6 }}>{row.qty}</td>
                <td style={{ padding: 6 }}>{row.cutLengthM.toFixed(2)}</td>
                <td style={{ padding: 6, color: "var(--text-muted)" }}>{row.dimensions}</td>
                <td style={{ padding: 6 }}>{row.massKg.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 10, marginBottom: 0 }}>
        <strong>Order Summary (incl. 5% waste):</strong> {rebar.totalMassKg} kg steel (~
        {rebar.stockBars6m} × 6m stock bars), {rebar.tieWireKg} kg binding wire —{" "}
        <strong>{formatZar(rebar.totalCost)}</strong> (supply + fixing)
      </p>
    </section>
  );
}
