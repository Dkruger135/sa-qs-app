export default function RoomForm({ room, prices, onChange }) {
  const update = (field, value) => onChange({ ...room, [field]: value });
  const kitchenLm = room.kitchenCupboardLm ?? room.cupboardLm ?? 0;
  const bedroomLm = room.bedroomCupboardLm ?? 0;

  return (
    <section>
      <h2>Tiles, Kitchen &amp; Bedroom Cupboards</h2>

      <label>
        Floor Finish:{" "}
        <select
          value={room.floorFinish}
          onChange={(e) => update("floorFinish", e.target.value)}
        >
          <option value="ceramic">Ceramic Tile (R{prices.flooringPerM2.ceramic}/m²)</option>
          <option value="porcelain">Porcelain Tile (R{prices.flooringPerM2.porcelain}/m²)</option>
          <option value="vinyl">Vinyl Plank (R{prices.flooringPerM2.vinyl}/m²)</option>
          <option value="screed">Cement Screed (R{prices.flooringPerM2.screed}/m²)</option>
        </select>
      </label>
      <br /><br />

      <label>
        Levelling screed thickness (mm; use 0 if not required):{" "}
        <input
          type="number"
          min="0"
          max="100"
          step="5"
          style={{ width: 70 }}
          value={room.screedThicknessMm ?? 25}
          onChange={(e) => update("screedThicknessMm", Math.max(0, +e.target.value || 0))}
        />
      </label>
      <br /><br />

      <label>
        Kitchen Cupboards (linear m):{" "}
        <input
          type="number"
          min="0"
          step="0.5"
          style={{ width: 70 }}
          value={kitchenLm}
          onChange={(e) => update("kitchenCupboardLm", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Bedroom Cupboards (linear m):{" "}
        <input
          type="number"
          min="0"
          step="0.5"
          style={{ width: 70 }}
          value={bedroomLm}
          onChange={(e) => update("bedroomCupboardLm", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Cupboard Finish:{" "}
        <select
          value={room.cupboardTier}
          onChange={(e) => update("cupboardTier", e.target.value)}
        >
          <option value="melamine">Melamine (R{prices.cupboardPerLm.melamine}/m)</option>
          <option value="wrapped">Supawood Wrapped (R{prices.cupboardPerLm.wrapped}/m)</option>
          <option value="duco">Duco Spray (R{prices.cupboardPerLm.duco}/m)</option>
        </select>
      </label>
    </section>
  );
}
