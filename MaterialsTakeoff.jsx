import { buildMaterialTakeoff } from "../qs/materialTakeoff";

function formatQuantity(quantity) {
  return Number(quantity).toLocaleString("en-ZA", {
    maximumFractionDigits: 2,
  });
}

export default function MaterialsTakeoff({ estimate, projectState }) {
  const rows = buildMaterialTakeoff(estimate, projectState);
  const totalFor = (predicate) =>
    rows.reduce((total, row) => total + (predicate(row) ? row.quantity : 0), 0);

  const highlights = [
    {
      label: "Cement (50 kg bags)",
      quantity: totalFor((row) => row.material === "Cement 42.5N (50 kg bag)"),
    },
    {
      label: "Sand (m³)",
      quantity: totalFor((row) => row.material === "Building / concrete sand"),
    },
    {
      label: "Reinforcing steel (kg)",
      quantity: totalFor((row) => row.material.endsWith("reinforcing steel")),
    },
    {
      label: "Binding wire (kg)",
      quantity: totalFor((row) => row.material === "Reinforcing tie wire"),
    },
    {
      label: "Stock bricks",
      quantity: totalFor((row) => row.material === "Stock bricks"),
    },
    {
      label: "Estimated material waste mass (kg)",
      quantity: estimate.constructionWaste?.wasteMassKg ?? 0,
    },
    {
      label: "Estimated waste volume (m³)",
      quantity: estimate.constructionWaste?.wasteVolumeM3 ?? 0,
    },
    {
      label: "4 m³ skips",
      quantity: estimate.constructionWaste?.skipCount ?? 0,
    },
  ];

  return (
    <section className="materials-takeoff">
      <h2>Materials Take-off &amp; Procurement List</h2>
      <p className="materials-takeoff-intro">
        Consolidated quantities for the materials currently modelled by the
        estimate. The schedule combines the same material across trades and
        shows current quantities, waste, and procurement quantities separately.
      </p>
      <div className="materials-takeoff-highlights">
        {highlights.map((item) => (
          <div className="materials-takeoff-highlight" key={item.label}>
            <span>{item.label}</span>
            <strong>{formatQuantity(item.quantity)}</strong>
          </div>
        ))}
      </div>
      <details className="materials-takeoff-details">
        <summary>View all material and allowance lines ({rows.length})</summary>
        <div className="materials-takeoff-table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Material / item</th>
                <th scope="col">Current model qty</th>
                <th scope="col">Wastage qty</th>
                <th scope="col">Procurement qty</th>
                <th scope="col">Unit</th>
                <th scope="col">Estimated waste mass (kg)</th>
                <th scope="col">Used in</th>
                <th scope="col">Basis / notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.material}-${row.unit}`}>
                  <td>{row.material}</td>
                  <td className="materials-takeoff-quantity">
                    {formatQuantity(row.quantity)}
                  </td>
                  <td className="materials-takeoff-quantity">
                    {formatQuantity(row.totalWasteQuantity)}
                  </td>
                  <td className="materials-takeoff-quantity">
                    {formatQuantity(row.procurementQuantity)}
                  </td>
                  <td>{row.unit}</td>
                  <td className="materials-takeoff-quantity">
                    {!row.isMaterial
                      ? "—"
                      : row.weightEstimateIncomplete
                        ? "Not modelled"
                        : formatQuantity(row.estimatedWasteMassKg)}
                  </td>
                  <td>{row.usedIn}</td>
                  <td>{row.notes || "Quantity from the estimate model."}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="materials-takeoff-disclaimer">
        Planning take-off only. New builds use a 5% minimum waste allowance;
        trade-specific allowances already in the model are retained, not stacked.
        Item weights and the 1,200 kg/m³ loose mixed-rubble density are provisional
        planning assumptions. The 4 m³ skip rate is pro-rated from the 6 m³ budget
        rate until replaced with a local hire-and-dump quote. Lines marked
        “Not modelled” are excluded from the waste-mass conversion, so skip counts
        may be understated. The cost top-up is calculated from trade-stage
        material totals; check it against the measured BOQ to catch mixed items
        with different waste factors. Verify every unit weight against the
        selected product. Bundled items and
        products without a detailed specification are shown as allowances.
        Final purchasing quantities must be checked against approved drawings,
        schedules, site conditions and supplier requirements by a registered
        QS and the relevant design professionals. This is not a certified tender
        BOQ or a replacement for professional review.
      </p>
    </section>
  );
}
