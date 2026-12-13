import { useState } from "react";
import { formatZar } from "../data/prices";
import { readFullBoqFile } from "../qs/boqReader";
import { buildSummaryFromBoq } from "../qs/boqToEstimator";
import { exportPricedBoqPdf } from "../qs/exportBoqPdf";
import { exportPricedBoqExcel } from "../qs/exportBoqExcel";
import PercentInput from "./PercentInput";

function numberValue(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export default function BoqUploader({
  prices,
  boqItems,
  onItemsChange,
  onApplyExtracted,
  allowManualItems = false,
  prelimPct,
  profitPct,
  includeVat,
  onChangePrelimPct,
  onChangeProfitPct,
  onChangeIncludeVat,
}) {
  const [boqFile, setBoqFile] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const items = boqItems || [];
  const summary = items.length > 0 ? buildSummaryFromBoq(items) : null;

  function commitItems(nextItems) {
    if (onItemsChange) onItemsChange(nextItems);
  }

  async function handleReadBoq() {
    if (!boqFile) return;
    setBusy(true);
    if (onItemsChange) onItemsChange([]);
    try {
      const parsed = await readFullBoqFile(boqFile, prices, setStatus);
      if (onItemsChange) onItemsChange(parsed);
      setStatus(`Priced ${parsed.length} BOQ items — review summary below and click Apply to Estimator.`);
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  }

  const rateMultiplier = 1 + profitPct / 100;
  const measuredQuoted = items.reduce(
    (sum, row) =>
      sum + numberValue(row.qty) * +(numberValue(row.rate) * rateMultiplier).toFixed(2),
    0
  );
  const prelims = +(measuredQuoted * (prelimPct / 100)).toFixed(2);
  const exclVat = +(measuredQuoted + prelims).toFixed(2);
  const vat = includeVat ? +(exclVat * 0.15).toFixed(2) : 0;
  const finalQuote = +(exclVat + vat).toFixed(2);

  const exportPayload = {
    sourceFile: boqFile,
    fileName: boqFile?.name,
    items,
    prelimPct,
    profitPct,
    includeVat,
  };

  function updateItem(index, field, value) {
    const nextItems = items.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const next = { ...item, [field]: value };
      next.total = +(numberValue(next.qty) * numberValue(next.rate)).toFixed(2);
      return next;
    });
    commitItems(nextItems);
  }

  function addManualItem() {
    commitItems([
      ...items,
      {
        sheet: "Manual",
        rowIndex: items.length,
        rateCol: 12,
        amtCol: 13,
        section: "Other",
        ref: "",
        description: "",
        unit: "item",
        qty: 1,
        rate: 0,
        total: 0,
      },
    ]);
  }

  return (
    <section>
      <h2>Editable BOQ (Excel, CSV or manual lines)</h2>
      <p className="estimate-disclaimer">
        PDF BOQ extraction is disabled in this prototype until a secure
        server-side reader is configured. Import an Excel/CSV BOQ or create
        lines below; PDFs are not sent to an AI service.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <input
          type="file"
          accept=".xlsx,.xls,.csv,.ods"
          aria-label="Choose a BOQ file"
          onChange={(e) => setBoqFile(e.target.files?.[0] || null)}
        />
        <button type="button" onClick={handleReadBoq} disabled={busy || !boqFile}>
          Import &amp; Price Excel BOQ
        </button>
        {allowManualItems && (
          <button type="button" onClick={addManualItem}>
            Add BOQ line
          </button>
        )}
        {items.length > 0 && (
          <>
            <button type="button" onClick={() => exportPricedBoqPdf(exportPayload)}>
              Export BOQ PDF
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await exportPricedBoqExcel(exportPayload);
                } catch (err) {
                  setStatus(err.message);
                }
              }}
            >
              Export BOQ Excel
            </button>
          </>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 10, alignItems: "center" }}>
        <label>
          P&amp;Gs (%):{" "}
          <PercentInput
            min={0}
            max={35}
            emptyValue={0}
            aria-label="P&Gs (%)"
            style={{ width: 64 }}
            value={prelimPct}
            onChange={onChangePrelimPct}
          />
        </label>
        <label>
          Profit markup on cost (%):{" "}
          <PercentInput
            min={0}
            max={60}
            emptyValue={0}
            aria-label="Profit markup on cost (%)"
            style={{ width: 64 }}
            value={profitPct}
            onChange={onChangeProfitPct}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={includeVat}
            onChange={(e) => onChangeIncludeVat(e.target.checked)}
          />
          Include 15% VAT
        </label>
      </div>

      {status && (
        <p role="status" aria-live="polite" style={{ marginTop: 8, marginBottom: 0, fontSize: 13.5, color: "var(--text-muted)" }}>
          {status}
        </p>
      )}

      {allowManualItems && items.length > 0 && (
        <div style={{ overflowX: "auto", marginTop: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 850 }}>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: "left", padding: 6 }}>Ref</th>
                <th scope="col" style={{ textAlign: "left", padding: 6 }}>Description</th>
                <th scope="col" style={{ textAlign: "left", padding: 6 }}>Unit</th>
                <th scope="col" style={{ textAlign: "right", padding: 6 }}>Qty</th>
                <th scope="col" style={{ textAlign: "right", padding: 6 }}>Rate (ZAR)</th>
                <th scope="col" style={{ textAlign: "right", padding: 6 }}>Line total</th>
                <th scope="col" style={{ padding: 6 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={`${item.sheet}-${item.rowIndex}-${index}`}>
                  <td style={{ padding: 6 }}>
                    <input
                      aria-label={`BOQ line ${index + 1} reference`}
                      value={item.ref}
                      onChange={(event) => updateItem(index, "ref", event.target.value)}
                    />
                  </td>
                  <td style={{ padding: 6 }}>
                    <input
                      aria-label={`BOQ line ${index + 1} description`}
                      value={item.description}
                      onChange={(event) =>
                        updateItem(index, "description", event.target.value)
                      }
                    />
                  </td>
                  <td style={{ padding: 6 }}>
                    <input
                      aria-label={`BOQ line ${index + 1} unit`}
                      value={item.unit}
                      onChange={(event) => updateItem(index, "unit", event.target.value)}
                    />
                  </td>
                  <td style={{ padding: 6 }}>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      aria-label={`BOQ line ${index + 1} quantity`}
                      value={item.qty}
                      onChange={(event) => updateItem(index, "qty", event.target.value)}
                    />
                  </td>
                  <td style={{ padding: 6 }}>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      aria-label={`BOQ line ${index + 1} rate`}
                      value={item.rate}
                      onChange={(event) => updateItem(index, "rate", event.target.value)}
                    />
                  </td>
                  <td style={{ padding: 6, textAlign: "right" }}>
                    {formatZar(numberValue(item.qty) * numberValue(item.rate))}
                  </td>
                  <td style={{ padding: 6, textAlign: "center" }}>
                    <button
                      type="button"
                      className="entry-secondary"
                      onClick={() =>
                        commitItems(items.filter((_, itemIndex) => itemIndex !== index))
                      }
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ color: "var(--text-muted)", fontSize: 12 }}>
            Check extracted quantities, units and rates against the source BOQ.
            Editing this table changes the exported quote; it does not alter the
            underlying plan or certify the measurements.
          </p>
        </div>
      )}

      {summary && (
        <div
          style={{
            marginTop: 10,
            padding: 12,
            background: "var(--bg-subtle)",
            border: "1px solid var(--border-light)",
            borderRadius: 12,
            fontSize: 13.5,
          }}
        >
          <div>
            <strong>Detected:</strong>{" "}
            {summary.length ?? "default"}m × {summary.width ?? "default"}m (H:{" "}
            {summary.wallHeight ?? "default"}m
            {summary.floors || summary.storeys
              ? `, Levels: ${summary.floors ?? summary.storeys}`
              : ""}
            ), {summary.doorCount ?? "default"} doors,{" "}
            {summary.windowCount ?? "default"} windows, {summary.wetPoints ?? "default"} wet points,{" "}
            {summary.lightPoints ?? "default"} lights, {summary.plugPoints ?? "default"} plugs,{" "}
            {summary.switchPoints ?? "default"} switches, {summary.cupboardLm ?? "default"}m cupboards.
          </div>
          {summary.rooms.length > 0 && (
            <div style={{ marginTop: 6 }}>
              <strong>Rooms / Bills ({summary.rooms.length}):</strong>{" "}
              {summary.rooms.map((r) => `${r.name} (${r.areaM2} m²)`).join(", ")}
            </div>
          )}
          {summary.missingSpecs.length > 0 && (
            <div style={{ marginTop: 6, color: "#fbbf24" }}>
              <strong>Not shown (kept at SA defaults):</strong>{" "}
              {summary.missingSpecs.join(", ")}
            </div>
          )}
          <div style={{ marginTop: 6 }}>
            Excl. VAT: <strong>{formatZar(exclVat)}</strong> | VAT:{" "}
            <strong>{formatZar(vat)}</strong> | Total: <strong>{formatZar(finalQuote)}</strong>
          </div>
          {onApplyExtracted && (
            <button
              type="button"
              style={{ marginTop: 10 }}
              onClick={() => {
                onApplyExtracted(summary);
                setStatus("Applied BOQ rooms, openings, services & defaults to estimator.");
              }}
            >
              Apply to Estimator
            </button>
          )}
        </div>
      )}
    </section>
  );
}
