import { useEffect, useState } from "react";

const DEFAULT_START = "2027-01-11";

function addWorkingWeeks(isoDate, weeks, skipShutdown) {
  const date = new Date(`${isoDate || DEFAULT_START}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  let daysLeft = Math.max(0, Math.round(weeks * 5));
  while (daysLeft > 0) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day === 0 || day === 6) continue;
    const m = date.getMonth();
    const d = date.getDate();
    const inShutdown = skipShutdown && ((m === 11 && d >= 15) || (m === 0 && d <= 10));
    if (!inShutdown) daysLeft -= 1;
  }
  return date.toISOString().slice(0, 10);
}

function buildAutoTasks(mode, estimate, boqItems) {
  const area = Math.max(40, Number(estimate?.geometry?.areaM2) || 120);
  const scale = Math.max(0.75, Math.min(2.6, area / 140));

  if (mode === "boq" && Array.isArray(boqItems) && boqItems.length > 0) {
    const groups = new Map();
    boqItems.forEach((row) => {
      const key = row.sheet || row.section || "Bill 1";
      groups.set(key, (groups.get(key) || 0) + (Number(row.total) || 0));
    });
    let cursor = 1;
    return Array.from(groups.entries()).map(([label, total], idx) => {
      const dur = Math.max(2, Math.min(8, Math.round(total / 250000) || 2));
      const start = idx === 0 ? 1 : cursor;
      cursor = Math.max(1, start + Math.max(1, dur - 1));
      return { id: `boq-${idx}`, label, startWeek: start, durationWeeks: dur };
    });
  }

  const prefix = mode === "pdf" ? "Plan — " : "";
  const w1 = Math.max(2, Math.round(2 * scale));
  const w2 = Math.max(2, Math.round(3 * scale));
  const w3 = Math.max(2, Math.round(2 * scale));
  const w4 = Math.max(2, Math.round(2 * scale));
  const w5 = Math.max(2, Math.round(3 * scale));
  const w6 = Math.max(1, Math.round(2 * scale));

  return [
    { id: "s1", label: `${prefix}1. Site Setup & Substructure`, startWeek: 1, durationWeeks: w1 },
    { id: "s2", label: `${prefix}2. Superstructure Brickwork`, startWeek: w1, durationWeeks: w2 },
    { id: "s3", label: `${prefix}3. Roof Structure & Covering`, startWeek: w1 + w2 - 1, durationWeeks: w3 },
    { id: "s4", label: `${prefix}4. First-Fix Plumbing & Electrical`, startWeek: w1 + w2, durationWeeks: w4 },
    { id: "s5", label: `${prefix}5. Plaster, Ceilings, Floors & Joinery`, startWeek: w1 + w2 + w3 - 1, durationWeeks: w5 },
    { id: "s6", label: `${prefix}6. Practical Completion & Externals`, startWeek: w1 + w2 + w3 + w5 - 2, durationWeeks: w6 },
  ];
}

export default function ConstructionProgramme({ estimate, planFile, boqItems = [] }) {
  const [sourceMode, setSourceMode] = useState("qsi");
  const [startDate, setStartDate] = useState(DEFAULT_START);
  const [skipShutdown, setSkipShutdown] = useState(true);
  const [tasks, setTasks] = useState(() => buildAutoTasks("qsi", estimate, boqItems));

  useEffect(() => {
    setTasks(buildAutoTasks(sourceMode, estimate, boqItems));
  }, [sourceMode, estimate?.geometry?.areaM2, boqItems.length, planFile?.name]);

  const totalWeeks = Math.max(
    4,
    ...tasks.map((t) => (Number(t.startWeek) || 1) + (Number(t.durationWeeks) || 1) - 1)
  );
  const handoverDate = addWorkingWeeks(startDate, totalWeeks, skipShutdown);

  function updateTask(id, field, value) {
    const clean = Math.max(1, Math.round(Number(value) || 1));
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: clean } : t)));
  }

  return (
    <section>
      <h2>Indicative Construction Programme (Gantt)</h2>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginBottom: 12 }}>
        <label>
          Source:{" "}
          <select value={sourceMode} onChange={(e) => setSourceMode(e.target.value)}>
            <option value="qsi">QSi Estimate Breakdown</option>
            <option value="pdf">
              PDF Plan Upload{planFile?.name ? ` (${planFile.name})` : ""}
            </option>
            <option value="boq">
              BOQ Upload{boqItems.length > 0 ? ` (${boqItems.length} items)` : ""}
            </option>
          </select>
        </label>
        <label>
          Site Start:{" "}
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={skipShutdown}
            onChange={(e) => setSkipShutdown(e.target.checked)}
          />
          Skip SA Dec Shutdown (15 Dec–10 Jan)
        </label>
      </div>

      {sourceMode === "boq" && boqItems.length === 0 && (
        <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 0 }}>
          Upload and price a BOQ above to switch bars to your BOQ sheets/units (showing default stages until then).
        </p>
      )}

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 660 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: 6 }}>Activity / Unit</th>
              <th style={{ textAlign: "right", padding: 6, width: 72 }}>Start Wk</th>
              <th style={{ textAlign: "right", padding: 6, width: 72 }}>Weeks</th>
              <th style={{ textAlign: "left", padding: 6, width: "44%" }}>
                Timeline (Weeks 1–{totalWeeks})
              </th>
              <th style={{ textAlign: "right", padding: 6, width: 96 }}>Finish</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const leftPct = ((task.startWeek - 1) / totalWeeks) * 100;
              const widthPct = Math.max(4, (task.durationWeeks / totalWeeks) * 100);
              const finish = addWorkingWeeks(
                startDate,
                task.startWeek + task.durationWeeks - 1,
                skipShutdown
              );
              return (
                <tr key={task.id} style={{ borderTop: "1px solid var(--border-light)" }}>
                  <td style={{ padding: 6 }}>{task.label}</td>
                  <td style={{ padding: 6, textAlign: "right" }}>
                    <input
                      type="number"
                      min="1"
                      max="104"
                      style={{ width: 58 }}
                      value={task.startWeek}
                      onChange={(e) => updateTask(task.id, "startWeek", e.target.value)}
                    />
                  </td>
                  <td style={{ padding: 6, textAlign: "right" }}>
                    <input
                      type="number"
                      min="1"
                      max="52"
                      style={{ width: 58 }}
                      value={task.durationWeeks}
                      onChange={(e) => updateTask(task.id, "durationWeeks", e.target.value)}
                    />
                  </td>
                  <td style={{ padding: 6 }}>
                    <div
                      style={{
                        position: "relative",
                        height: 16,
                        borderRadius: 999,
                        background: "var(--bg-subtle)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          top: 2,
                          bottom: 2,
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                          borderRadius: 999,
                          background: "var(--accent)",
                        }}
                      />
                    </div>
                  </td>
                  <td style={{ padding: 6, textAlign: "right" }}>{finish}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>
        Indicative Duration: <strong>{totalWeeks} weeks</strong> | Target Handover:{" "}
        <strong>{handoverDate}</strong>
      </p>
    </section>
  );
}
