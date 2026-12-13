import { useEffect, useState } from "react";
import { lookupSiteTopography, searchAddressSuggestions } from "../qs/topography";

export default function QuickHouseForm({ onApplyPreset, onApplySlope }) {
  const [sizeMode, setSizeMode] = useState("area");
  const [floorAreaM2, setFloorAreaM2] = useState(0);
  const [length, setLength] = useState(0);
  const [width, setWidth] = useState(0);
  const [bedrooms, setBedrooms] = useState(0);
  const [bathrooms, setBathrooms] = useState(0);
  const [garageType, setGarageType] = useState("none");
  const [storeys, setStoreys] = useState("single");

  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [pinCoords, setPinCoords] = useState(null);
  const [topoNote, setTopoNote] = useState("");
  const [appliedNote, setAppliedNote] = useState("");
  const [busy, setBusy] = useState(false);

  function syncPreset(overrides = {}) {
    const next = {
      sizeMode,
      floorAreaM2,
      length,
      width,
      bedrooms,
      bathrooms,
      garageType,
      storeys,
      ...overrides,
    };
    onApplyPreset(next);

    const activeSize =
      next.sizeMode === "area" ? next.floorAreaM2 : next.length * next.width;
    if (activeSize > 0 || next.garageType !== "none") {
      const garageLabel =
        next.garageType === "double"
          ? "double garage (+36 m²)"
          : next.garageType === "single"
            ? "single garage (+18 m²)"
            : "no garage";
      setAppliedNote(
        `Live QS: ${next.bedrooms} bed, ${next.bathrooms} bath, ${next.storeys}-storey, ${garageLabel}.`
      );
    } else {
      setAppliedNote("");
    }
  }

  useEffect(() => {
    if (selectedSite && address === selectedSite.label) return;
    const timer = setTimeout(async () => {
      if (address.trim().length < 3) {
        setSuggestions([]);
        return;
      }
      try {
        const list = await searchAddressSuggestions(address);
        setSuggestions(list);
      } catch {
        setSuggestions([]);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [address, selectedSite]);

  async function runSlopeLookup(siteChoice = selectedSite, queryText = address) {
    setBusy(true);
    setTopoNote("Checking site elevation across footprint...");
    try {
      const result = await lookupSiteTopography(
        queryText,
        length || 12,
        width || 10,
        siteChoice
      );
      setPinCoords({ lat: result.lat, lng: result.lng });
      if (onApplySlope) {
        onApplySlope(result.slopePercent);
      }
      setTopoNote(
        `${result.source}: ${result.minElevM}m–${result.maxElevM}m ASL -> ${result.slopePercent}% slope applied.`
      );
    } catch (err) {
      setTopoNote(err.message);
    } finally {
      setBusy(false);
    }
  }

  const mapEmbedUrl = pinCoords
    ? `https://maps.google.com/maps?q=${pinCoords.lat},${pinCoords.lng}&z=17&output=embed`
    : "";
  return (
    <section>
      <h2>Quick House Setup &amp; Map Slope</h2>

      <div style={{ display: "grid", gap: 10 }}>
        <label>
          Size Input:{" "}
          <select
            value={sizeMode}
            onChange={(e) => {
              const val = e.target.value;
              setSizeMode(val);
              syncPreset({ sizeMode: val });
            }}
          >
            <option value="area">Floor Area (m²)</option>
            <option value="dims">Length × Width (m)</option>
          </select>
        </label>

        {sizeMode === "area" ? (
          <label>
            House Floor Area (m²):{" "}
            <input
              type="number"
              min="0"
              step="5"
              style={{ width: 84 }}
              value={floorAreaM2}
              onChange={(e) => {
                const val = Math.max(0, +e.target.value || 0);
                setFloorAreaM2(val);
                syncPreset({ floorAreaM2: val });
              }}
            />
          </label>
        ) : (
          <label>
            Living footprint L × W (m; garage added separately):{" "}
            <input
              type="number"
              min="0"
              step="0.5"
              style={{ width: 68 }}
              value={length}
              onChange={(e) => {
                const val = Math.max(0, +e.target.value || 0);
                setLength(val);
                syncPreset({ length: val });
              }}
            />{" "}
            ×{" "}
            <input
              type="number"
              min="0"
              step="0.5"
              style={{ width: 68 }}
              value={width}
              onChange={(e) => {
                const val = Math.max(0, +e.target.value || 0);
                setWidth(val);
                syncPreset({ width: val });
              }}
            />
          </label>
        )}
        {sizeMode === "dims" && storeys === "double" && (
          <small style={{ color: "var(--text-muted)" }}>
            Assumes the upper floor has the same living footprint; confirm its actual area from the plans.
          </small>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <label>
            Bedrooms:{" "}
            <input
              type="number"
              min="0"
              max="12"
              step="1"
              style={{ width: 58 }}
              value={bedrooms}
              onChange={(e) => {
                const val = Math.max(0, +e.target.value || 0);
                setBedrooms(val);
                syncPreset({ bedrooms: val });
              }}
            />
          </label>
          <label>
            Bathrooms:{" "}
            <input
              type="number"
              min="0"
              max="10"
              step="1"
              style={{ width: 58 }}
              value={bathrooms}
              onChange={(e) => {
                const val = Math.max(0, +e.target.value || 0);
                setBathrooms(val);
                syncPreset({ bathrooms: val });
              }}
            />
          </label>
        </div>

        <label>
          Garage:{" "}
          <select
            value={garageType}
            onChange={(e) => {
              const val = e.target.value;
              setGarageType(val);
              syncPreset({ garageType: val });
            }}
          >
            <option value="none">None</option>
            <option value="single">Single (3.0 × 6.0 m — 18 m²)</option>
            <option value="double">Double (6.0 × 6.0 m — 36 m²)</option>
          </select>
        </label>

        <label>
          Storeys:{" "}
          <select
            value={storeys}
            onChange={(e) => {
              const val = e.target.value;
              setStoreys(val);
              syncPreset({ storeys: val });
            }}
          >
            <option value="single">Single Storey</option>
            <option value="double">Double Storey (incl. suspended slab)</option>
          </select>
        </label>
      </div>

      {appliedNote && (
        <p style={{ fontSize: 12, color: "var(--accent)", marginBottom: 0 }}>
          {appliedNote}
        </p>
      )}

      <hr />

      <div style={{ position: "relative" }}>
        <label htmlFor="property-address" style={{ display: "block", marginBottom: 4 }}>
          Property Address (SA):
        </label>
        <input
          id="property-address"
          type="text"
          placeholder="Start typing a street address..."
          style={{ width: "100%" }}
          value={address}
          onChange={(e) => {
            setSelectedSite(null);
            setAddress(e.target.value);
          }}
        />
        {suggestions.length > 0 && (
          <div
            style={{
              marginTop: 4,
              border: "1px solid var(--border-strong)",
              borderRadius: 10,
              background: "#121820",
              maxHeight: 150,
              overflowY: "auto",
            }}
          >
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedSite(item);
                  setAddress(item.label);
                  setSuggestions([]);
                  runSlopeLookup(item, item.label);
                }}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  background: "var(--accent-soft)",
                  borderBottom: "1px solid var(--border-light)",
                  borderRadius: 0,
                  boxShadow: "none",
                  fontSize: 12,
                  padding: "7px 10px",
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        style={{ marginTop: 10 }}
        onClick={() => runSlopeLookup(selectedSite, address)}
        disabled={busy || !address.trim()}
      >
        Check Site Slope
      </button>

      {topoNote && (
        <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
          {topoNote}
        </p>
      )}

      {mapEmbedUrl && (
        <iframe
          title="Property Location Map"
          src={mapEmbedUrl}
          style={{
            width: "100%",
            height: 150,
            border: "1px solid var(--border-light)",
            borderRadius: 10,
          }}
          loading="lazy"
        />
      )}
    </section>
  );
}
