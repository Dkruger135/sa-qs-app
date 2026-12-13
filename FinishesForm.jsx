export default function FinishesForm({ finishes, room, onChangeFinishes, onChangeRoom }) {
  const update = (field, value) => onChangeFinishes({ ...finishes, [field]: value });

  return (
    <section>
      <h2>Plaster, Paint, Ceilings &amp; Tops</h2>

      <label>
        External Wall Finish / Plaster:{" "}
        <select
          value={finishes.externalPlasterType || "smooth"}
          onChange={(e) => update("externalPlasterType", e.target.value)}
        >
          <option value="smooth">Smooth 15mm Cement Plaster</option>
          <option value="bagged">Bagged / Slurry Wash</option>
          <option value="textured">Textured Scratch / Gamazine</option>
          <option value="facebrick">Facebrick (No External Plaster / Paint)</option>
        </select>
      </label>
      <br /><br />

      <label>
        Interior Paint:{" "}
        <select
          value={finishes.interiorPaintTier || "pva"}
          onChange={(e) => update("interiorPaintTier", e.target.value)}
        >
          <option value="pva">Standard Matt PVA</option>
          <option value="washableSheen">Washable Low-Sheen</option>
        </select>
      </label>
      <br /><br />

      <label>
        Exterior Paint:{" "}
        <select
          value={finishes.exteriorPaintTier || "acrylic"}
          onChange={(e) => update("exteriorPaintTier", e.target.value)}
          disabled={finishes.externalPlasterType === "facebrick"}
        >
          <option value="acrylic">Weatherproof Acrylic</option>
          <option value="elastomeric">Coastal Elastomeric</option>
        </select>
      </label>
      <br /><br />

      <label>
        <input
          type="checkbox"
          checked={finishes.includeSkimCoat}
          onChange={(e) => update("includeSkimCoat", e.target.checked)}
        />{" "}
        Internal plaster skim coat (RhinoLite)
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={finishes.includeCeilingInsulation}
          onChange={(e) => update("includeCeilingInsulation", e.target.checked)}
        />{" "}
        135mm ceiling insulation rolls
      </label>
      <br /><br />

      <label>
        Shower / Wet-Area Waterproofing (m²):{" "}
        <input
          type="number"
          min="0"
          step="1"
          style={{ width: 60 }}
          value={finishes.wetAreaWaterproofM2}
          onChange={(e) => update("wetAreaWaterproofM2", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Kitchen Countertop:{" "}
        <select
          value={room.countertopType || "quartz"}
          onChange={(e) => onChangeRoom({ ...room, countertopType: e.target.value })}
        >
          <option value="postform">Postform / Formica</option>
          <option value="granite">Granite</option>
          <option value="quartz">Engineered Quartz</option>
        </select>
      </label>
    </section>
  );
}
