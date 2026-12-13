export default function FootprintForm({ room, onChange }) {
  const perimeter = +(2 * ((room.length || 0) + (room.width || 0))).toFixed(1);

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Building Footprint</h2>

      <label>
        Length (m):{" "}
        <input
          type="number"
          min="1"
          step="0.1"
          style={{ width: 70 }}
          value={room.length}
          onChange={(e) => onChange("length", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Width (m):{" "}
        <input
          type="number"
          min="1"
          step="0.1"
          style={{ width: 70 }}
          value={room.width}
          onChange={(e) => onChange("width", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Wall Height (m):{" "}
        <input
          type="number"
          min="2"
          step="0.1"
          style={{ width: 70 }}
          value={room.wallHeight}
          onChange={(e) => onChange("wallHeight", +e.target.value || 0)}
        />
      </label>

      <p style={{ fontSize: 13, color: "#555", marginBottom: 0 }}>
        Auto-synced perimeter: <strong>{perimeter} m</strong>
      </p>
    </section>
  );
}
