import { useState } from "react";
import { formatZar } from "../data/prices";
import {
  ASAQS_TRADE_MAP,
  buildStageCashflow,
  buildStandardsAudit,
} from "../qs/standardsAudit";

export default function ComplianceAndCashflow({ estimate, projectState }) {
  const [retentionPct, setRetentionPct] = useState(10);
  const [showMap, setShowMap] = useState(false);

  const audit = buildStandardsAudit(estimate, projectState);
  const draws = buildStageCashflow(estimate?.total || 0, retentionPct);

  return (
    <section>
      <h2>Standards Check &amp; JBCC Stage Cash Flow</h2>
      <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 0 }}>
        Pre-submission estimate checks aligned with ASAQS, SANS, and NHBRC workflows. Final compliance requires registered professional sign-off.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 10,
          marginBottom: 14,
        }}
      >
        {audit.checks.map((item) => (
          <div
            key={`${item.code}-${item.title}`}
            style={{
              padding: 10,
              borderRadius: 12,
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-light)",
              fontSize: 12.5,
            }}
          >
            <strong>
              {item.code}: {item.title}
            </strong>
            <div style={{ marginTop: 4, fontWeight: 600, color: "var(--accent)" }}>
              {item.status}
            </div>
            <div style={{ marginTop: 2, color: "var(--text-muted)" }}>{item.detail}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <strong>6-Stage Progress Draw Schedule (excl. VAT)</strong>
        <label>
          Retention (%):{" "}
          <input
            type="number"
            min="0"
            max="20"
            step="1"
            style={{ width: 62 }}
            value={retentionPct}
            onChange={(e) => setRetentionPct(Math.max(0, +e.target.value || 0))}
          />
        </label>
      </div>

      <div style={{ overflowX: "auto", marginBottom: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: 6 }}>Stage</th>
              <th style={{ textAlign: "right", padding: 6 }}>Share</th>
              <th style={{ textAlign: "right", padding: 6 }}>Gross Draw</th>
              <th style={{ textAlign: "right", padding: 6 }}>Retention</th>
              <th style={{ textAlign: "right", padding: 6 }}>Net Claim</th>
            </tr>
          </thead>
          <tbody>
            {draws.map((row) => (
              <tr key={row.stage} style={{ borderTop: "1px solid var(--border-light)" }}>
                <td style={{ padding: 6 }}>{row.stage}</td>
                <td style={{ padding: 6, textAlign: "right" }}>{row.pct}%</td>
                <td style={{ padding: 6, textAlign: "right" }}>{formatZar(row.grossDraw)}</td>
                <td style={{ padding: 6, textAlign: "right" }}>{formatZar(row.retentionHeld)}</td>
                <td style={{ padding: 6, textAlign: "right", fontWeight: 600 }}>
                  {formatZar(row.netPayable)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button type="button" onClick={() => setShowMap((prev) => !prev)}>
        {showMap ? "Hide ASAQS Trade Mapping" : "View ASAQS / SANS Trade Mapping"}
      </button>

      {showMap && (
        <div style={{ overflowX: "auto", marginTop: 10 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: 6 }}>QSi Trade</th>
                <th style={{ textAlign: "left", padding: 6 }}>ASAQS SSM Section</th>
                <th style={{ textAlign: "left", padding: 6 }}>SANS Reference</th>
              </tr>
            </thead>
            <tbody>
              {ASAQS_TRADE_MAP.map((row) => (
                <tr key={row.trade} style={{ borderTop: "1px solid var(--border-light)" }}>
                  <td style={{ padding: 6 }}>{row.trade}</td>
                  <td style={{ padding: 6 }}>{row.asaqs}</td>
                  <td style={{ padding: 6, color: "var(--text-muted)" }}>{row.sans}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
