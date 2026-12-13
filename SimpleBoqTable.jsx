import { formatZar, formatZarUnitRate } from "../data/prices";

function buildRows(estimate) {
  const {
    geometry,
    preliminaries,
    demolition,
    earthworks,
    rebar,
    foundationWalls,
    surfaceBed,
    wetWorks,
    openings,
    structural,
    roofing,
    plumbing,
    electrical,
    plasterPaint,
    ceilings,
    flooring,
    cupboards,
    secondFix,
    externalWorks,
    extras,
  } = estimate;

  const skipCost =
    demolition?.rubbleRemovalMethod === "skip" ? demolition?.skipCost ?? 0 : 0;
  const rubbleRemovalCost =
    demolition?.rubbleRemovalMethod === "cartAway"
      ? demolition?.rubbleRemovalCost ?? 0
      : 0;
  const demolitionWork = {
    ...demolition,
    materialCost: Math.max(
      0,
      (demolition?.materialCost ?? 0) - skipCost - rubbleRemovalCost
    ),
    totalCost: Math.max(
      0,
      (demolition?.totalCost ?? 0) - skipCost - rubbleRemovalCost
    ),
  };

  const raw = [
    { item: "Site setup & builder's preparation (auto)", qty: `${preliminaries?.clearedAreaM2 ?? 0} m²`, data: preliminaries },
    { item: "Demolition & strip-out (excluding disposal)", qty: `${demolition?.neatRubbleM3 ?? 0} m³ rubble generated`, data: demolitionWork },
    { item: "6 m³ rubble skip hire & landfill", qty: `${demolition?.skips6m3 ?? 0} skips @ ${formatZarUnitRate(demolition?.skip6m3Rate ?? 1450)} each`, data: { materialCost: skipCost, labourCost: 0, totalCost: skipCost } },
    { item: "Rubble cart-away & tipping", qty: `${demolition?.rubbleRemovalM3 ?? 0} m³ incl. 5% waste @ ${formatZarUnitRate(demolition?.rubbleCartAwayRate ?? 290)}/m³`, data: { materialCost: rubbleRemovalCost, labourCost: 0, totalCost: rubbleRemovalCost } },
    { item: "Foundation digging & concrete footings (auto)", qty: `${earthworks?.footingConcreteM3 ?? 0} m³`, data: earthworks },
    { item: "Foundation reinforcing steel (auto)", qty: `${rebar?.totalMassKg ?? 0} kg`, data: rebar },
    { item: "Below-ground foundation brickwork (auto)", qty: `${(foundationWalls?.bricksNeeded ?? 0).toLocaleString("en-ZA")} bricks`, data: foundationWalls },
    { item: "Concrete floor slab & damp-proofing (auto)", qty: `${surfaceBed?.slabConcreteM3 ?? 0} m³`, data: surfaceBed },
    { item: "House brick walls (auto)", qty: `${(wetWorks?.bricksNeeded ?? 0).toLocaleString("en-ZA")} bricks`, data: wetWorks },
    { item: "Doors, windows & lintels", qty: `${openings?.doorCount ?? 0} doors, ${openings?.windowCount ?? 0} windows`, data: openings },
    { item: "Beams, columns & upper slab (auto)", qty: `${(geometry?.areaM2 ?? 0).toFixed(0)} m²`, data: structural },
    { item: "Roof trusses & roof covering (auto)", qty: `${roofing?.roofAreaM2 ?? 0} m²`, data: roofing },
    { item: "Hidden water & waste pipes (auto)", qty: `${plumbing?.wetPoints ?? 0} points`, data: plumbing },
    { item: "Wiring, DB board & safety certificate (auto)", qty: `${electrical?.totalPoints ?? 0} points`, data: electrical },
    { item: "Plaster & paint (inside + outside)", qty: `${(plasterPaint?.internalWallM2 ?? 0) + (plasterPaint?.externalWallM2 ?? 0)} m²`, data: plasterPaint },
    { item: "Ceilings & roof insulation", qty: `${ceilings?.boards ?? 0} boards`, data: ceilings },
    { item: "Flooring & skirting", qty: `${flooring?.tiledArea ?? 0} m²`, data: flooring },
    { item: "Kitchen & bedroom cupboards + tops", qty: `${cupboards?.cupboardLm ?? 0} m`, data: cupboards },
    { item: "Toilets, basins, showers, taps & switches", qty: "Complete set", data: secondFix },
    { item: "Outside paving, boundary wall, pool & garden", qty: `${externalWorks?.pavingM2 ?? 0} m² paving`, data: externalWorks },
    { item: "Added extras (solar, aircon, heating, garage)", qty: "Selected", data: extras },
  ];

  return raw
    .map((row) => {
      const total = row.data?.totalCost ?? row.data?.cost ?? 0;
      const labour = row.data?.labourCost ?? 0;
      const materials = row.data?.materialCost ?? Math.max(0, total - labour);
      return { item: row.item, qty: row.qty, materials, labour, total };
    })
    .filter((row) => row.total > 0);
}

export default function SimpleBoqTable({ estimate }) {
  const rows = buildRows(estimate);
  const totalMaterials = rows.reduce((sum, r) => sum + r.materials, 0);
  const totalLabour = rows.reduce((sum, r) => sum + r.labour, 0);
  const subtotal = estimate.subtotal ?? totalMaterials + totalLabour;
  const contingency = estimate.contingency ?? subtotal * 0.12;
  const grandTotal = estimate.total ?? subtotal + contingency;

  return (
    <section>
      <h2>Automatic Bill of Quantities (Materials &amp; Labour)</h2>
      <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 0 }}>
        Items marked <strong>(auto)</strong> include standard South African foundations, steel,
        roofing, plumbing, and electrical compliance calculated from your house size and rooms.
      </p>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 620 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border-light)", color: "var(--text-muted)" }}>
              <th style={{ textAlign: "left", padding: "8px 6px" }}>Item</th>
              <th style={{ textAlign: "left", padding: "8px 6px" }}>Included Qty</th>
              <th style={{ textAlign: "right", padding: "8px 6px" }}>Materials</th>
              <th style={{ textAlign: "right", padding: "8px 6px" }}>Labour</th>
              <th style={{ textAlign: "right", padding: "8px 6px" }}>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.item} style={{ borderBottom: "1px solid var(--border-light)" }}>
                <td style={{ padding: "8px 6px" }}>{row.item}</td>
                <td style={{ padding: "8px 6px", color: "var(--text-muted)" }}>{row.qty}</td>
                <td style={{ padding: "8px 6px", textAlign: "right" }}>{formatZar(row.materials)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right" }}>{formatZar(row.labour)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontWeight: 700 }}>
                  {formatZar(row.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: "2px solid var(--border-light)", fontWeight: 700 }}>
              <td colSpan={2} style={{ padding: "8px 6px" }}>Build Subtotal</td>
              <td style={{ padding: "8px 6px", textAlign: "right" }}>{formatZar(totalMaterials)}</td>
              <td style={{ padding: "8px 6px", textAlign: "right" }}>{formatZar(totalLabour)}</td>
              <td style={{ padding: "8px 6px", textAlign: "right" }}>{formatZar(subtotal)}</td>
            </tr>
            <tr>
              <td colSpan={4} style={{ padding: "6px", color: "var(--text-muted)" }}>
                Safety Buffer / Contingency (12%)
              </td>
              <td style={{ padding: "6px", textAlign: "right" }}>{formatZar(contingency)}</td>
            </tr>
            <tr style={{ fontSize: 15, fontWeight: 800, color: "var(--accent)" }}>
              <td colSpan={4} style={{ padding: "10px 6px" }}>Estimated Total (excl. VAT)</td>
              <td style={{ padding: "10px 6px", textAlign: "right" }}>{formatZar(grandTotal)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
