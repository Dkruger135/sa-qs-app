export default function FoundationWallsForm({ foundationWalls, onChange }) {
  const update = (field, value) => onChange({ ...foundationWalls, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Substructure Foundation Walls</h2>

      <label>
        Wall Thickness:{" "}
        <select
          value={foundationWalls.wallType}
          onChange={(e) => update("wallType", e.target.value)}
        >
          <option value="double">220mm Double-Skin (External)</option>
          <option value="single">110mm Single-Skin (Internal)</option>
        </select>
      </label>
      <br /><br />

      <label>
        Plinth Height Above Ground to FFL (m):{" "}
        <input
          type="number"
          min="0"
          max="1.5"
          step="0.05"
          value={foundationWalls.plinthHeightAboveGround}
          onChange={(e) => update("plinthHeightAboveGround", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Brickforce Every (courses):{" "}
        <input
          type="number"
          min="1"
          max="6"
          step="1"
          value={foundationWalls.brickforceEveryCourses}
          onChange={(e) => update("brickforceEveryCourses", +e.target.value || 3)}
        />
      </label>
      <br /><br />

      <label>
        <input
          type="checkbox"
          checked={foundationWalls.fillCavity}
          onChange={(e) => update("fillCavity", e.target.checked)}
        />{" "}
        Fill 220mm substructure cavity with concrete
      </label>
    </section>
  );
}
