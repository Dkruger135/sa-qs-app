import { detectRegionId } from "../data/regions";

const GMAPS_HOST = "maps" + ".googleapis.com";
const PLACES_HOST = "places" + ".googleapis.com";
const OSM_HOST = "nominatim" + ".openstreetmap.org";
const METEO_HOST = "api" + ".open-meteo.com";

function parseCoordPair(input) {
  const match = String(input || "")
    .trim()
    .match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { id: "direct", label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, lat, lng };
}

export async function searchAddressSuggestions(query) {
  const trimmed = String(query || "").trim();
  if (trimmed.length < 3) return [];

  const direct = parseCoordPair(trimmed);
  if (direct) return [direct];

  const mapsKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "").trim();
  if (mapsKey) {
    try {
      const res = await fetch(`https://${PLACES_HOST}/v1/places:autocomplete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": mapsKey,
        },
        body: JSON.stringify({
          input: trimmed,
          includedRegionCodes: ["za"],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const items = (data?.suggestions || [])
          .map((s) => s.placePrediction)
          .filter(Boolean)
          .slice(0, 5)
          .map((p) => ({
            id: p.placeId,
            placeId: p.placeId,
            label: p.text?.text || trimmed,
          }));
        if (items.length > 0) return items;
      }
    } catch {
      // Fall back to OpenStreetMap search below
    }
  }

  const osmUrl = `https://${OSM_HOST}/search?format=json&addressdetails=1&limit=5&countrycodes=za&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(osmUrl);
  if (!res.ok) return [];
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((r) => ({
    id: String(r.place_id),
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}

async function resolveSelectedSite(selection, fallbackQuery, mapsKey) {
  if (selection?.lat != null && selection?.lng != null) {
    return selection;
  }

  if (selection?.placeId && mapsKey) {
    const res = await fetch(
      `https://${PLACES_HOST}/v1/places/${encodeURIComponent(selection.placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": mapsKey,
          "X-Goog-FieldMask": "location,formattedAddress",
        },
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.location) {
        return {
          lat: data.location.latitude,
          lng: data.location.longitude,
          label: data.formattedAddress || selection.label,
        };
      }
    }
  }

  const direct = parseCoordPair(fallbackQuery);
  if (direct) return direct;

  const matches = await searchAddressSuggestions(fallbackQuery);
  if (matches.length === 0) {
    throw new Error("Address not found. Try picking a suggestion from the list.");
  }
  return resolveSelectedSite(matches[0], fallbackQuery, mapsKey);
}

function buildSlopeSamplePoints(lat, lng, radiusM) {
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((lat * Math.PI) / 180);
  const dLat = radiusM / metersPerDegLat;
  const dLng = radiusM / metersPerDegLng;

  return [
    { lat: lat + dLat, lng },
    { lat: lat - dLat, lng },
    { lat, lng: lng + dLng },
    { lat, lng: lng - dLng },
  ];
}

async function fetchElevations(points, mapsKey) {
  if (mapsKey) {
    try {
      const locs = points.map((p) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`).join("|");
      const gUrl = `https://${GMAPS_HOST}/maps/api/elevation/json?locations=${encodeURIComponent(locs)}&key=${encodeURIComponent(mapsKey)}`;
      const res = await fetch(gUrl);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.results) && data.results.length === 4) {
          return {
            source: "Google Maps Elevation",
            elevations: data.results.map((r) => Number(r.elevation) || 0),
          };
        }
      }
    } catch {
      // Fall through to free DEM datasets
    }
  }

  const lats = points.map((p) => p.lat.toFixed(6)).join(",");
  const lngs = points.map((p) => p.lng.toFixed(6)).join(",");
  const mUrl = `https://${METEO_HOST}/v1/elevation?latitude=${lats}&longitude=${lngs}`;
  const res = await fetch(mUrl);
  const data = await res.json();
  if (!Array.isArray(data?.elevation) || data.elevation.length < 4) {
    throw new Error("Could not read ground elevations for that location.");
  }
  return {
    source: "Copernicus DEM (90m baseline)",
    elevations: data.elevation.map((e) => Number(e) || 0),
  };
}

export async function lookupSiteTopography(query, lengthM = 12, widthM = 10, selection = null) {
  const mapsKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "").trim();
  const site = await resolveSelectedSite(selection, query, mapsKey);

  const regionId = detectRegionId(site.label, site.lat, site.lng);
  window.dispatchEvent(new CustomEvent("sa-region-detected", { detail: { regionId } }));

  const radiusM = mapsKey ? Math.max(15, Math.hypot(Number(lengthM) || 12, Number(widthM) || 10) / 2) : 45;
  const samplePts = buildSlopeSamplePoints(site.lat, site.lng, radiusM);
  const { source, elevations } = await fetchElevations(samplePts, mapsKey);

  const nsRise = Math.abs(elevations[0] - elevations[1]);
  const ewRise = Math.abs(elevations[2] - elevations[3]);
  const steepestRise = Math.max(nsRise, ewRise);
  const baselineSpanM = radiusM * 2;
  const slopePercent = Math.min(35, +((steepestRise / baselineSpanM) * 100).toFixed(1));

  return {
    label: site.label,
    lat: site.lat,
    lng: site.lng,
    regionId,
    source,
    minElevM: +Math.min(...elevations).toFixed(1),
    maxElevM: +Math.max(...elevations).toFixed(1),
    riseM: +steepestRise.toFixed(2),
    slopePercent,
  };
}
