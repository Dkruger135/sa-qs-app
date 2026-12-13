import { useState } from "react";
import { formatZar } from "../data/prices";
import { computeEmptyLotToHandover } from "../qs/emptyLotCosting";

export default function EmptyLotCostingCard({
  rooms,
  extracted,
  floors,
  onChangeFloors,
  prices,
}) {
  const [prelimPct, setPrelimPct] = useState(8);
  const [contingencyPct, setContingencyPct] = useState(5);
  const [includeVat, setIncludeVat] = useState(true);

  const result = computeEmptyLotToHandover({
    rooms,
    extracted,
    floors,
    prices,
    prelimPct,
    contingencyPct,
    includeVat,
  });

  return (
    <section>
      <h2>Empty Lot to Handover — Full Project Costing (SANS / NHBRC Basis)</h2>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginBottom: 12 }}>
        <label>
          Floors / Storeys:{" "}
          <input
            type="number"
            min="1"
            max="30"
            step="1"
            style={{ width: 62 }}
            value={floors}
            onChange={(e) =>
              onChangeFloors(Math.max(1, Math.min(30, Math.round(+e.target.value || 1))))
            }
          />
        </label>
        <label>
          P&amp;Gs (%):{" "}
          <input
            type="number"
            min="0"
            max="35"
            step="0.5"
            style={{ width: 62 }}
            value={prelimPct}
            onChange={(e) => setPrelimPct(Math.max(0, +e.target.value || 0))}
          />
        </label>
        <label>
          Contingency (%):{" "}
          <input
            type="number"
            min="0"
            max="25"
            step="0.5"
            style={{ width: 62 }}
            value={contingencyPct}
            onChange={(e) => setContingencyPct(Math.max(0, +e.target.value || 0))}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={includeVat}
            onChange={(e) => setIncludeVat(e.target.checked)}
          />
          Include 15% SA VAT
        </label>
      </div>

      {result.totalGfaM2 <= 0 ? (
        <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 0 }}>
          Add rooms manually or apply a PDF / BOQ above to calculate foundations, steel, slabs, services, finishes, and handover totals.
        </p>
      ) : (
        <>
          <p style={{ fontSize: 12, color: "var(--accent)", marginTop: 0 }}>
            GFA: <strong>{result.totalGfaM2} m²</strong> across{" "}
            <strong>{result.levelCount} floor(s)</strong> (Footprint:{" "}
            <strong>{result.footprintM2} m²</strong>) | Strip Footing:{" "}
            <strong>
              {result.engineering.footingWidthMm}×{result.engineering.footingDepthMm} mm
            </strong>{" "}
            in <strong>{result.engineering.trenchDepthMm} mm</strong> trench | Rebar:{" "}
            <strong>
              {(result.engineering.footingSteelKg + result.engineering.suspendedSteelKg).toFixed(0)} kg
            </strong>
          </p>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: 6 }}>Build Stage</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Engineering / Default Basis</th>
                  <th style={{ textAlign: "right", padding: 6 }}>Qty</th>
                  <th style={{ textAlign: "right", padding: 6 }}>Amount (ZAR)</th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((line) => (
                  <tr key={line.stage} style={{ borderTop: "1px solid var(--border-light)" }}>
                    <td style={{ padding: 6, fontWeight: 600 }}>{line.stage}</td>
                    <td style={{ padding: 6, color: "var(--text-muted)" }}>{line.spec}</td>
                    <td style={{ padding: 6, textAlign: "right" }}>{line.qty}</td>
                    <td style={{ padding: 6, textAlign: "right", fontWeight: 600 }}>
                      {formatZar(line.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p style={{ marginTop: 10, marginBottom: 4, fontSize: 12.5 }}>
            Net Build: <strong>{formatZar(result.netCost)}</strong> | P&amp;Gs (
            {prelimPct}%): <strong>{formatZar(result.prelims)}</strong> | Contingency (
            {contingencyPct}%): <strong>{formatZar(result.contingency)}</strong> | Excl. VAT:{" "}
            <strong>{formatZar(result.exclVat)}</strong> | VAT (15%):{" "}
            <strong>{formatZar(result.vat)}</strong>
          </p>
          <h3>
            Total Empty Lot to Handover ({includeVat ? "Incl. 15% VAT" : "Excl. VAT"}):{" "}
            {formatZar(result.totalInclVat)} (
            {formatZar(result.totalInclVat / result.totalGfaM2)}/m²)
          </h3>
        </>
      )}
    </section>
  );
}
