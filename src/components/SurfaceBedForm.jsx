export default function SurfaceBedForm({ surfaceBed, onChange }) {
  const update = (field, value) => onChange({ ...surfaceBed, [field]: value });

  return (
    <section style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8 }}>
      <h2>Stage 2: Surface Bed / Floor Slab</h2>

      <label>
        Hardcore Fill (mm):{" "}
        <input
          type="number"
          min="0"
          max="450"
          step="25"
          value={surfaceBed.hardcoreThicknessMm}
          onChange={(e) => update("hardcoreThicknessMm", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Sand Blinding (mm):{" "}
        <input
          type="number"
          min="0"
          max="100"
          step="10"
          value={surfaceBed.blindingThicknessMm}
          onChange={(e) => update("blindingThicknessMm", +e.target.value || 0)}
        />
      </label>
      <br /><br />

      <label>
        Concrete Slab Thickness (mm):{" "}
        <input
          type="number"
          min="75"
          max="200"
          step="15"
          value={surfaceBed.slabThicknessMm}
          onChange={(e) => update("slabThicknessMm", +e.target.value || 100)}
        />
      </label>
      <br /><br />

      <label>
        <input
          type="checkbox"
          checked={surfaceBed.includeMesh}
          onChange={(e) => update("includeMesh", e.target.checked)}
        />{" "}
        Include Ref 193 welded mesh (6.0m × 2.4m sheets)
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={surfaceBed.includeSoilPoisoning}
          onChange={(e) => update("includeSoilPoisoning", e.target.checked)}
        />{" "}
        Under-slab termite / soil poisoning
      </label>
      <br />

      <label>
        <input
          type="checkbox"
          checked={surfaceBed.includeEdgeFormwork}
          onChange={(e) => update("includeEdgeFormwork", e.target.checked)}
        />{" "}
        Perimeter slab edge formwork
      </label>
    </section>
  );
}
