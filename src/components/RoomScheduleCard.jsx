import { useState } from "react";
import { formatZar } from "../data/prices";
import {
  FLOOR_FINISH_OPTIONS,
  ROOM_TYPES,
  generateStarterRooms,
  normalizeRoom,
  rollupRoomSchedule,
} from "../qs/roomSchedule";

export default function RoomScheduleCard({ rooms, onChangeRooms, prices }) {
  const [totalAreaM2, setTotalAreaM2] = useState(0);
  const [bedrooms, setBedrooms] = useState(0);
  const [bathrooms, setBathrooms] = useState(0);

  const summary = rollupRoomSchedule(rooms, prices);

  function updateRoom(id, patch) {
    const next = rooms.map((room) => {
      if (room.id !== id) return room;
      const updated = { ...room, ...patch };
      if (patch.length !== undefined || patch.width !== undefined) {
        updated.areaM2 = +(
          Math.max(1, Number(updated.length) || 1) *
          Math.max(1, Number(updated.width) || 1)
        ).toFixed(2);
      }
      const cleared = new Set();
      if (patch.floorFinish) cleared.add("floor");
      if (patch.wallFinish) cleared.add("walls");
      if (patch.ceilingType) cleared.add("ceiling");
      if (patch.corniceType) cleared.add("cornice");
      if (patch.skirtingType) cleared.add("skirting");
      if (patch.cupboardLm !== undefined) cleared.add("cupboards");
      if (patch.fittingsNote !== undefined) cleared.add("fittings");
      if (cleared.size > 0) {
        updated.missingFlags = (updated.missingFlags || []).filter(
          (f) => !cleared.has(f)
        );
      }
      return updated;
    });
    onChangeRooms(next);
  }

  function handleAddRoom() {
    const idx = rooms.length;
    onChangeRooms([
      ...rooms,
      normalizeRoom(
        {
          id: `room-${Date.now()}`,
          name: `Room ${idx + 1}`,
          type: "bedroom",
          length: 3.6,
          width: 3.2,
        },
        idx
      ),
    ]);
  }

  function handleRemoveRoom(id) {
    onChangeRooms(rooms.filter((r) => r.id !== id));
  }

  return (
    <section id="rooms">
      <h2>Room-by-Room Schedule &amp; Separate Finish Allowances</h2>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 12 }}>
        <label>
          Floor Area (m²):
          <input
            type="number"
            min="0"
            max="1200"
            style={{ width: 72 }}
            value={totalAreaM2}
            onChange={(e) => setTotalAreaM2(Math.max(0, +e.target.value || 0))}
          />
        </label>
        <label>
          Beds:
          <input
            type="number"
            min="0"
            max="12"
            style={{ width: 52 }}
            value={bedrooms}
            onChange={(e) => setBedrooms(Math.max(0, +e.target.value || 0))}
          />
        </label>
        <label>
          Baths:
          <input
            type="number"
            min="0"
            max="10"
            style={{ width: 52 }}
            value={bathrooms}
            onChange={(e) => setBathrooms(Math.max(0, +e.target.value || 0))}
          />
        </label>
        <button
          type="button"
          onClick={() =>
            onChangeRooms(generateStarterRooms({ totalAreaM2, bedrooms, bathrooms }))
          }
        >
          Auto-Fill Rooms
        </button>
        <button type="button" onClick={handleAddRoom}>
          + Add Room
        </button>
      </div>
      {rooms.length === 0 ? (
        <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 0 }}>
          No rooms loaded yet — apply a PDF plan, apply a BOQ, use Quick House Setup, or click Auto-Fill Rooms.
        </p>
      ) : (
        <>
          {summary.defaultCount > 0 && (
            <p style={{ fontSize: 12, color: "var(--accent)", marginTop: 0 }}>
              {summary.defaultCount} room(s) use standard SA defaults for missing specs — edit any cell to override.
            </p>
          )}

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 980 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: 6 }}>Room</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Type</th>
                  <th style={{ textAlign: "right", padding: 6 }}>L (m)</th>
                  <th style={{ textAlign: "right", padding: 6 }}>W (m)</th>
                  <th style={{ textAlign: "right", padding: 6 }}>m²</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Floor</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Walls</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Ceiling</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Cornice</th>
                  <th style={{ textAlign: "left", padding: 6 }}>Skirting</th>
                  <th style={{ textAlign: "right", padding: 6 }}>BIC (m)</th>
                  <th style={{ textAlign: "center", padding: 6 }}>Spec</th>
                  <th style={{ padding: 6 }} />
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => {
                  const isDefault = (room.missingFlags || []).length > 0;
                  return (
                    <tr key={room.id} style={{ borderTop: "1px solid var(--border-light)" }}>
                      <td style={{ padding: 5 }}>
                        <input
                          type="text"
                          style={{ width: 118 }}
                          value={room.name}
                          onChange={(e) => updateRoom(room.id, { name: e.target.value })}
                        />
                      </td>
                      <td style={{ padding: 5 }}>
                        <select
                          value={room.type}
                          onChange={(e) => updateRoom(room.id, { type: e.target.value })}
                        >
                          {ROOM_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: 5, textAlign: "right" }}>
                        <input
                          type="number"
                          min="1"
                          step="0.1"
                          style={{ width: 54 }}
                          value={room.length}
                          onChange={(e) => updateRoom(room.id, { length: +e.target.value || 1 })}
                        />
                      </td>
                      <td style={{ padding: 5, textAlign: "right" }}>
                        <input
                          type="number"
                          min="1"
                          step="0.1"
                          style={{ width: 54 }}
                          value={room.width}
                          onChange={(e) => updateRoom(room.id, { width: +e.target.value || 1 })}
                        />
                      </td>
                      <td style={{ padding: 5, textAlign: "right", fontWeight: 600 }}>
                        {Number(room.areaM2).toFixed(1)}
                      </td>
                      <td style={{ padding: 5 }}>
                        <select
                          value={room.floorFinish}
                          onChange={(e) => updateRoom(room.id, { floorFinish: e.target.value })}
                        >
                          {FLOOR_FINISH_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: 5 }}>
                        <select
                          value={room.wallFinish}
                          onChange={(e) => updateRoom(room.id, { wallFinish: e.target.value })}
                        >
                          <option value="paint">PVA Paint</option>
                          <option value="splashback_and_paint">Splashback + Paint</option>
                          <option value="tile_and_paint">Wall Tiles + Paint</option>
                        </select>
                      </td>
                      <td style={{ padding: 5 }}>
                        <select
                          value={room.ceilingType || "gypsum_board"}
                          onChange={(e) => updateRoom(room.id, { ceilingType: e.target.value })}
                        >
                          <option value="gypsum_board">Gypsum Board</option>
                          <option value="moisture_board">Moisture Board</option>
                          <option value="fibre_cement">Fibre Cement</option>
                        </select>
                      </td>
                      <td style={{ padding: 5 }}>
                        <select
                          value={room.corniceType || "cove_75mm"}
                          onChange={(e) => updateRoom(room.id, { corniceType: e.target.value })}
                        >
                          <option value="cove_75mm">75 mm Cove</option>
                          <option value="none">None</option>
                        </select>
                      </td>
                      <td style={{ padding: 5 }}>
                        <select
                          value={room.skirtingType || "none"}
                          onChange={(e) => updateRoom(room.id, { skirtingType: e.target.value })}
                        >
                          <option value="timber_skirting">Timber</option>
                          <option value="tile_skirting">Tile</option>
                          <option value="none">None</option>
                        </select>
                      </td>
                      <td style={{ padding: 5, textAlign: "right" }}>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          style={{ width: 54 }}
                          value={room.cupboardLm ?? 0}
                          onChange={(e) =>
                            updateRoom(room.id, { cupboardLm: Math.max(0, +e.target.value || 0) })
                          }
                        />
                      </td>
                      <td
                        style={{
                          padding: 5,
                          textAlign: "center",
                          fontSize: 11,
                          fontWeight: 700,
                          color: isDefault ? "#fbbf24" : "var(--accent)",
                        }}
                      >
                        {isDefault ? "Default" : "PDF / Set"}
                      </td>
                      <td style={{ padding: 5 }}>
                        <button
                          type="button"
                          aria-label={`Remove ${room.name}`}
                          onClick={() => handleRemoveRoom(room.id)}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
          gap: 8,
          marginTop: 12,
          fontSize: 12,
        }}
      >
        <div>Floor Tiling ({summary.floorTileM2.toFixed(1)} m²): <strong>{formatZar(summary.floorTileZar)}</strong></div>
        <div>Laminate ({summary.laminateM2.toFixed(1)} m²): <strong>{formatZar(summary.laminateZar)}</strong></div>
        <div>Carpeting ({summary.carpetM2.toFixed(1)} m²): <strong>{formatZar(summary.carpetZar)}</strong></div>
        <div>Exposed Screed ({summary.screedM2.toFixed(1)} m²): <strong>{formatZar(summary.screedZar)}</strong></div>
        <div>Wall &amp; Ceiling Paint ({summary.paintM2.toFixed(1)} m²): <strong>{formatZar(summary.paintZar)}</strong></div>
        <div>Wall Tiling ({summary.wallTileM2.toFixed(1)} m²): <strong>{formatZar(summary.wallTileZar)}</strong></div>
        <div>Ceilings ({summary.ceilingM2.toFixed(1)} m²): <strong>{formatZar(summary.ceilingZar)}</strong></div>
        <div>Cornicing ({summary.corniceM.toFixed(1)} m): <strong>{formatZar(summary.corniceZar)}</strong></div>
        <div>Skirtings ({summary.skirtingM.toFixed(1)} m): <strong>{formatZar(summary.skirtingZar)}</strong></div>
        <div>Cupboards ({summary.cupboardLm.toFixed(1)} m): <strong>{formatZar(summary.cupboardZar)}</strong></div>
        <div>Fittings &amp; Fixtures: <strong>{formatZar(summary.fittingsZar)}</strong></div>
      </div>

      <h3>Room Finishes &amp; Fittings Total: {formatZar(summary.grandTotal)}</h3>
    </section>
  );
}
