import { useState } from "react";
import { STANDARD_WINDOWS, getWindowSchedule } from "../qs/openings";

export default function OpeningsForm({
  openings,
  internalWallLengthM,
  onChangeOpenings,
  onChangeInternalWall,
}) {
  const [stdId, setStdId] = useState(STANDARD_WINDOWS[3].id);
  const [stdType, setStdType] = useState("aluminium");
  const [stdQty, setStdQty] = useState(1);

  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(900);
  const [customType, setCustomType] = useState("aluminium");
  const [customQty, setCustomQty] = useState(1);

  const update = (field, value) => onChangeOpenings({ ...openings, [field]: value });

  const internalCount = openings.internalDoorCount ?? 0;
  const externalCount = openings.externalDoorCount ?? openings.doorCount ?? 0;
  const internalType = openings.internalDoorType || "hollowCore";
  const externalType = openings.externalDoorType || openings.doorType || "timber";
  const schedule = getWindowSchedule(openings);

  function saveSchedule(next) {
    const totalQty = next.reduce((sum, row) => sum + (Math.max(0, +row.qty || 0)), 0);
    onChangeOpenings({
      ...openings,
      windowSchedule: next,
      windowCount: totalQty,
    });
  }

  function addStandard() {
    const preset = STANDARD_WINDOWS.find((w) => w.id === stdId) || STANDARD_WINDOWS[0];
    const row = {
      id: `win-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${Math.round(preset.widthM * 1000)} × ${Math.round(preset.heightM * 1000)} mm`,
      widthM: preset.widthM,
      heightM: preset.heightM,
      qty: Math.max(1, Math.round(+stdQty || 1)),
      type: stdType,
    };
    saveSchedule([...schedule, row]);
  }

  function addCustom() {
    const wMm = Math.max(200, Math.round(+customW || 600));
    const hMm = Math.max(200, Math.round(+customH || 600));
    const row = {
      id: `win-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${wMm} × ${hMm} mm (Custom)`,
      widthM: +(wMm / 1000).toFixed(3),
      heightM: +(hMm / 1000).toFixed(3),
      qty: Math.max(1, Math.round(+customQty || 1)),
      type: customType,
    };
    saveSchedule([...schedule, row]);
  }

  function updateRowQty(id, qty) {
    const next = schedule.map((row) =>
      row.id === id ? { ...row, qty: Math.max(0, Math.round(+qty || 0)) } : row
    );
    saveSchedule(next);
  }

  function removeRow(id) {
    saveSchedule(schedule.filter((row) => row.id !== id));
  }

  return (
    <section>
      <h2>Brickwork, Doors &amp; Window Schedule</h2>

      <label>
        Internal 110mm Wall Length (m):{" "}
        <input
          type="number"
          min="0"
          step="0.5"
          style={{ width: 65 }}
          value={internalWallLengthM}
          onChange={(e) => onChangeInternalWall(+e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Internal Doors:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={internalCount}
          onChange={(e) => update("internalDoorCount", +e.target.value || 0)}
        />
      </label>{" "}
      <select
        value={internalType}
        onChange={(e) => update("internalDoorType", e.target.value)}
      >
        <option value="hollowCore">Hollow-Core Internal</option>
        <option value="timber">Solid Timber</option>
        <option value="aluminium">Aluminium Glazed</option>
      </select>
      <br /><br />

      <label>
        External Doors:{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 55 }}
          value={externalCount}
          onChange={(e) => update("externalDoorCount", +e.target.value || 0)}
        />
      </label>{" "}
      <select
        value={externalType}
        onChange={(e) => update("externalDoorType", e.target.value)}
      >
        <option value="timber">Solid Timber External</option>
        <option value="aluminium">Aluminium Glazed</option>
        <option value="hollowCore">Hollow-Core</option>
      </select>

      <hr />

      <div style={{ marginBottom: 8 }}>
        <strong>Add Standard Window</strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
          <select value={stdId} onChange={(e) => setStdId(e.target.value)}>
            {STANDARD_WINDOWS.map((w) => (
              <option key={w.id} value={w.id}>{w.label}</option>
            ))}
          </select>
          <select value={stdType} onChange={(e) => setStdType(e.target.value)}>
            <option value="aluminium">Aluminium</option>
            <option value="doubleGlazed">Double-Glazed</option>
            <option value="steel">Steel</option>
          </select>
          <input
            type="number"
            min="1"
            step="1"
            style={{ width: 52 }}
            value={stdQty}
            onChange={(e) => setStdQty(+e.target.value || 1)}
          />
          <button type="button" onClick={addStandard}>Add</button>
        </div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <strong>Add Custom Window (mm)</strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
          <input
            type="number"
            min="200"
            step="50"
            style={{ width: 72 }}
            placeholder="W (mm)"
            value={customW}
            onChange={(e) => setCustomW(+e.target.value || 0)}
          />
          <span>×</span>
          <input
            type="number"
            min="200"
            step="50"
            style={{ width: 72 }}
            placeholder="H (mm)"
            value={customH}
            onChange={(e) => setCustomH(+e.target.value || 0)}
          />
          <select value={customType} onChange={(e) => setCustomType(e.target.value)}>
            <option value="aluminium">Aluminium</option>
            <option value="doubleGlazed">Double-Glazed</option>
            <option value="steel">Steel</option>
          </select>
          <input
            type="number"
            min="1"
            step="1"
            style={{ width: 52 }}
            value={customQty}
            onChange={(e) => setCustomQty(+e.target.value || 1)}
          />
          <button type="button" onClick={addCustom}>Add Custom</button>
        </div>
      </div>

      {schedule.length > 0 && (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: 4 }}>Size</th>
              <th style={{ textAlign: "left", padding: 4 }}>Frame</th>
              <th style={{ textAlign: "left", padding: 4 }}>Qty</th>
              <th style={{ padding: 4 }} />
            </tr>
          </thead>
          <tbody>
            {schedule.map((row, idx) => (
              <tr key={row.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={{ padding: 4 }}>W{idx + 1}: {row.label}</td>
                <td style={{ padding: 4 }}>{row.type}</td>
                <td style={{ padding: 4 }}>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    style={{ width: 48 }}
                    value={row.qty}
                    onChange={(e) => updateRowQty(row.id, e.target.value)}
                  />
                </td>
                <td style={{ padding: 4 }}>
                  <button type="button" onClick={() => removeRow(row.id)}>×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
