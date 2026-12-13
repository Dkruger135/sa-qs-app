import { useEffect, useState } from "react";
import { SA_REGIONS } from "../data/regions";
import { formatZar } from "../data/prices";
import { lookupSiteTopography, searchAddressSuggestions } from "../qs/topography";
import { downloadEstimatePdf } from "../qs/exportPdf";
import EstimateSummary from "./EstimateSummary";
import ComplianceAndCashflow from "./ComplianceAndCashflow";
import BendingSchedule from "./BendingSchedule";

const INITIAL_FORM = {
  floorAreaM2: "",
  propertyAreaM2: "",
  bedrooms: "",
  bathrooms: "",
  kitchens: "1",
  cupboardBedrooms: "",
  storeys: "1",
};

const INITIAL_ADD_ONS = {
  poolType: "none",
  poolLengthM: 6,
  poolWidthM: 3,
  poolAvgDepthM: 1.4,
  includePoolCoping: true,
  includePoolHeatPump: false,
  solarPackage: "none",
  landscapingTier: "none",
  landscapingAreaM2: 60,
  boundaryWallType: "none",
  fenceLengthM: "",
  includeDrivewayGate: false,
  electricFenceEnabled: false,
  securityCameraCount: "0",
};

const POOL_LABELS = {
  none: "None selected",
  fibreglass: "Fibreglass shell",
  concrete: "Concrete (gunite and marbelite)",
};

const FENCE_LABELS = {
  none: "None selected",
  vibracrete: "Precast vibracrete",
  plasteredBrick: "1.8 m plastered brick wall",
  clearVu: "ClearVu security fence",
  upvc: "uPVC fencing",
};

function numberValue(value) {
  return Number(value) || 0;
}

export default function HomeownerEstimator({
  estimate,
  projectState,
  onGenerate,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [addOns, setAddOns] = useState(INITIAL_ADD_ONS);
  const [address, setAddress] = useState("");
  const [selectedSite, setSelectedSite] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [regionId, setRegionId] = useState(SA_REGIONS[0].id);
  const [searchError, setSearchError] = useState("");
  const [topographyError, setTopographyError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasEstimate, setHasEstimate] = useState(false);
  const [projectDetails, setProjectDetails] = useState(null);
  const [downloadStatus, setDownloadStatus] = useState("");

  useEffect(() => {
    if (selectedSite && address === selectedSite.label) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      if (address.trim().length < 3) {
        if (active) setSuggestions([]);
        return;
      }
      try {
        const matches = await searchAddressSuggestions(address);
        if (active) {
          setSuggestions(matches);
          setSearchError(
            matches.length === 0
              ? "No matches found. Try a fuller South African address or coordinates."
              : ""
          );
        }
      } catch (error) {
        if (active) {
          setSuggestions([]);
          setSearchError(
            error instanceof Error
              ? error.message
              : "Could not search that location. You can still enter it and try again."
          );
        }
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [address, selectedSite]);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateAddOn(field, value) {
    setAddOns((current) => ({ ...current, [field]: value }));
  }

  function getValidatedForm() {
    const requiredFields = [
      form.floorAreaM2,
      form.propertyAreaM2,
      form.bedrooms,
      form.bathrooms,
      form.kitchens,
      form.cupboardBedrooms,
    ];
    if (
      requiredFields.some(
        (value) => !String(value).trim() || !Number.isFinite(Number(value))
      )
    ) {
      throw new Error("Complete all the house size and room-count fields.");
    }

    const values = {
      floorAreaM2: numberValue(form.floorAreaM2),
      propertyAreaM2: numberValue(form.propertyAreaM2),
      bedrooms: numberValue(form.bedrooms),
      bathrooms: numberValue(form.bathrooms),
      kitchens: numberValue(form.kitchens),
      cupboardBedrooms: numberValue(form.cupboardBedrooms),
      storeys: numberValue(form.storeys),
    };
    if (
      values.floorAreaM2 < 20 ||
      values.floorAreaM2 > 1200 ||
      values.propertyAreaM2 < 50 ||
      values.propertyAreaM2 > 10000
    ) {
      throw new Error("Enter a house area from 20–1,200 m² and a property area from 50–10,000 m².");
    }
    if (
      values.bedrooms < 0 ||
      values.bedrooms > 12 ||
      !Number.isInteger(values.bedrooms) ||
      values.cupboardBedrooms < 0 ||
      !Number.isInteger(values.cupboardBedrooms) ||
      values.bathrooms < 1 ||
      values.bathrooms > 10 ||
      !Number.isInteger(values.bathrooms) ||
      values.kitchens < 1 ||
      values.kitchens > 5 ||
      !Number.isInteger(values.kitchens) ||
      values.cupboardBedrooms > values.bedrooms
    ) {
      throw new Error("Check the room counts. Built-in cupboards can only be assigned to bedrooms.");
    }
    if (values.storeys < 1 || values.storeys > 2 || !Number.isInteger(values.storeys)) {
      throw new Error("Choose one or two storeys. This quick estimate does not support taller buildings.");
    }
    return values;
  }

  function getValidatedAddOns(values) {
    const poolLengthM = Number(addOns.poolLengthM);
    const poolWidthM = Number(addOns.poolWidthM);
    const poolAvgDepthM = Number(addOns.poolAvgDepthM);
    if (
      addOns.poolType !== "none" &&
      (!Number.isFinite(poolLengthM) ||
        poolLengthM < 2 ||
        poolLengthM > 25 ||
        !Number.isFinite(poolWidthM) ||
        poolWidthM < 1.5 ||
        poolWidthM > 15 ||
        !Number.isFinite(poolAvgDepthM) ||
        poolAvgDepthM < 0.9 ||
        poolAvgDepthM > 2.4)
    ) {
      throw new Error("Check the pool dimensions. Length must be 2–25 m, width 1.5–15 m, and depth 0.9–2.4 m.");
    }

    const landscapingAreaM2 = Number(addOns.landscapingAreaM2);
    if (
      addOns.landscapingTier !== "none" &&
      (!Number.isFinite(landscapingAreaM2) ||
        landscapingAreaM2 < 5 ||
        landscapingAreaM2 > values.propertyAreaM2)
    ) {
      throw new Error("Enter a landscaping area from 5 m² up to the property area.");
    }

    const perimeterEstimateM = +(4 * Math.sqrt(values.propertyAreaM2)).toFixed(1);
    const enteredFenceLength = String(addOns.fenceLengthM).trim();
    const fenceLengthM = enteredFenceLength
      ? Number(enteredFenceLength)
      : perimeterEstimateM;
    const hasFence = addOns.boundaryWallType !== "none";
    if (
      (hasFence || addOns.electricFenceEnabled) &&
      (!Number.isFinite(fenceLengthM) || fenceLengthM < 1 || fenceLengthM > 1000)
    ) {
      throw new Error("Enter a boundary length from 1–1,000 m, or leave it blank to use the rough square-erf estimate.");
    }

    const externalWorks = {
      poolType: addOns.poolType,
      poolLengthM,
      poolWidthM,
      poolAvgDepthM,
      includePoolCoping: addOns.includePoolCoping,
      includePoolHeatPump: addOns.includePoolHeatPump,
      landscapingTier: addOns.landscapingTier,
      landscapingAreaM2:
        addOns.landscapingTier === "none" ? 0 : landscapingAreaM2,
      boundaryWallType:
        addOns.boundaryWallType === "none"
          ? "plasteredBrick"
          : addOns.boundaryWallType,
      boundaryWallLengthM: hasFence ? fenceLengthM : 0,
      includeDrivewayGate: hasFence && addOns.includeDrivewayGate,
      electricFenceEnabled: addOns.electricFenceEnabled,
      electricFenceLengthM: addOns.electricFenceEnabled ? fenceLengthM : 0,
      securityCameraCount: Number(addOns.securityCameraCount) || 0,
    };

    return {
      externalWorks,
      homeExtras: {
        solarPackage: addOns.solarPackage,
        underfloorHeatingType: "none",
        airconUnits: 0,
        garageType: "none",
      },
      extraSelections: {
        ...addOns,
        fenceLengthM:
          hasFence || addOns.electricFenceEnabled ? fenceLengthM : 0,
        perimeterEstimateM,
      },
    };
  }

  async function generateEstimate(useTerrainCheck) {
    setTopographyError("");
    setDownloadStatus("");
    let values;
    let addOnDetails;
    try {
      values = getValidatedForm();
      addOnDetails = getValidatedAddOns(values);
    } catch (error) {
      setTopographyError(error.message);
      return;
    }
    if (!address.trim()) {
      setTopographyError("Enter the South African property address to check the site.");
      return;
    }

    setBusy(true);
    try {
      let topography = null;
      if (useTerrainCheck) {
        const footprintArea = values.floorAreaM2 / values.storeys;
        const length = Math.sqrt(footprintArea * 1.35);
        const width = footprintArea / Math.max(length, 1);
        topography = await lookupSiteTopography(
          address,
          length + 4,
          width + 4,
          selectedSite
        );
      }

      const details = {
        ...values,
        ...addOnDetails,
        address: selectedSite?.label || address.trim(),
        regionId: topography?.regionId || regionId,
        topography,
      };
      onGenerate(details);
      setProjectDetails(details);
      setHasEstimate(true);
      setTopographyError("");
    } catch (error) {
      setTopographyError(
        error instanceof Error
          ? error.message
          : "The site could not be checked. Try another address or continue with a level-site assumption."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload() {
    setDownloadStatus("Preparing estimate PDF...");
    try {
      await downloadEstimatePdf("");
      setDownloadStatus("Estimate PDF downloaded.");
    } catch (error) {
      setDownloadStatus(
        error instanceof Error ? error.message : "Could not create the estimate PDF."
      );
    }
  }

  if (hasEstimate && projectDetails) {
    const selectedRegion =
      SA_REGIONS.find((item) => item.id === projectDetails.regionId) || SA_REGIONS[0];
    const clearanceArea = estimate.preliminaries.clearedAreaM2;
    const external = estimate.externalWorks;
    const extras = estimate.extras;
    const selections = projectDetails.extraSelections;

    return (
      <div className="homeowner-results">
        <div className="homeowner-results-header">
          <div>
            <span className="entry-eyebrow">Your preliminary estimate</span>
            <h1>Estimated build cost</h1>
            <p>
              Based on {projectDetails.floorAreaM2} m², {projectDetails.bedrooms}{" "}
              bedroom(s), {projectDetails.bathrooms} bathroom(s), and{" "}
              {projectDetails.kitchens} kitchen(s).
            </p>
          </div>
          <button
            type="button"
            className="entry-secondary"
            onClick={() => setHasEstimate(false)}
          >
            Edit details
          </button>
        </div>

        <section className="homeowner-report-details">
          <h2>Homeowner Project Details</h2>
          <p><strong>Property:</strong> {projectDetails.address}</p>
          <p>
            <strong>House / erf:</strong> {projectDetails.floorAreaM2} m² house
            ({projectDetails.storeys} storey) on a {projectDetails.propertyAreaM2} m² property.
          </p>
          <p>
            <strong>Site working allowance:</strong> {clearanceArea} m², based on
            the estimated footprint with a 2 m working clearance around it. Actual
            site access and clearing requirements may differ. The erf size is
            recorded for context; it does not determine paving, drainage,
            boundary walls, or other external-work quantities.
          </p>
          <p><strong>Regional rates:</strong> {selectedRegion.label}</p>
          <p>
            <strong>Location check:</strong>{" "}
            {projectDetails.topography
              ? `${projectDetails.topography.source} indicates an approximate ${projectDetails.topography.slopePercent}% slope. This is a terrain screening estimate, not a land survey.`
              : "Not completed; a level-site assumption was used."}
          </p>
          <p>
            <strong>Foundation basis:</strong> The elevation result is not used
            as a design slope. Foundation and reinforcement quantities use
            standard preliminary assumptions until a site survey and soil
            classification are available.
          </p>
          <p>
            <strong>Cupboard allowance:</strong> Standard allowance for{" "}
            {projectDetails.cupboardBedrooms} bedroom(s) with built-in cupboards.
          </p>
          <p>
            <strong>Other quantities:</strong> Doors, windows, roof, and service
            points are modelled from the house size and room counts because
            detailed plans and specifications were not provided.
          </p>
          <p>
            <strong>Optional extras:</strong> Pool:{" "}
            {POOL_LABELS[selections.poolType] || "None selected"}; solar:{" "}
            {extras.solarLabel || "None"}; landscaping:{" "}
            {external.landscapingTier === "none"
              ? "None selected"
              : `${external.landscapingLabel}, ${external.landscapingAreaM2} m²`}
            ; boundary:{" "}
            {external.wallM > 0
              ? `${FENCE_LABELS[selections.boundaryWallType]}, ${external.wallM} m`
              : "None selected"}
            ; electric fence:{" "}
            {external.electricFenceEnabled
              ? `${external.electricFenceLengthM} m`
              : "None selected"}
            ; CCTV:{" "}
            {external.securityCameraCount > 0
              ? `${external.securityCameraCount} cameras`
              : "None selected"}
            .
          </p>
          <p className="estimate-disclaimer">
            This is an indicative budget estimate, not an exact quote, measured
            BOQ, engineering design, NHBRC approval, or construction certificate.
            Foundations and steel must be confirmed against a site survey, soil
            classification, final building plans, and review by registered
            professionals. Confirm current NHBRC and municipal requirements before
            building.
          </p>
        </section>

        <section className="homeowner-report-addons">
          <h2>Selected Add-ons</h2>
          <p>
            <strong>Swimming pool:</strong>{" "}
            {external.poolType === "none"
              ? "None selected"
              : `${POOL_LABELS[external.poolType]} (${selections.poolLengthM} × ${selections.poolWidthM} × ${selections.poolAvgDepthM} m) — ${formatZar(external.poolCost)}`}
          </p>
          <p>
            <strong>Solar and backup:</strong> {extras.solarLabel || "None"} —{" "}
            {formatZar(extras.totalCost)}
          </p>
          <p>
            <strong>Landscaping:</strong>{" "}
            {external.landscapingTier === "none"
              ? "None selected"
              : `${external.landscapingLabel}, ${external.landscapingAreaM2} m² — ${formatZar(external.landscapingCost)}`}
          </p>
          <p>
            <strong>Boundary wall / fence:</strong>{" "}
            {external.wallM > 0
              ? `${FENCE_LABELS[selections.boundaryWallType]}, ${external.wallM} m — ${formatZar(external.boundaryWallCost)}`
              : "None selected"}
            {external.gateCost > 0
              ? `; automated driveway gate — ${formatZar(external.gateCost)}`
              : ""}
          </p>
          <p>
            <strong>Electric fencing:</strong>{" "}
            {external.electricFenceEnabled
              ? `${external.electricFenceLengthM} m — ${formatZar(external.electricFenceCost)}`
              : "None selected"}
          </p>
          <p>
            <strong>CCTV:</strong>{" "}
            {external.securityCameraCount > 0
              ? `${external.securityCameraCount} cameras with recorder and installation — ${formatZar(external.securityCameraCost)}`
              : "None selected"}
          </p>
          <p className="location-note">
            These are preliminary budget allowances, not supplier quotations.
            Security equipment rates need confirmation with an installer; the
            boundary length defaults to a square-erf estimate unless edited.
          </p>
        </section>

        {projectDetails.propertyAreaM2 < clearanceArea && (
          <section className="estimate-warning" role="status">
            The estimated working area is larger than the entered property area.
            Check the house footprint, storeys, and erf measurements.
          </section>
        )}

        <EstimateSummary
          estimate={estimate}
          projectState={projectState}
          includeVatByDefault
        />
        <ComplianceAndCashflow estimate={estimate} projectState={projectState} />
        <BendingSchedule rebar={estimate.rebar} />

        <div className="homeowner-export">
          <p>
            Download the cost summary, quantities, trade allowances, and
            available reinforcement schedule as a PDF. A registered QS must
            verify measurements and rates before this is used as a tender BOQ.
          </p>
          <button type="button" onClick={handleDownload}>
            Download estimate PDF
          </button>
          {downloadStatus && (
            <p role="status" aria-live="polite">{downloadStatus}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="homeowner-form-card">
      <span className="entry-eyebrow">Homeowner estimate</span>
      <h1>Tell us about the home you want to build</h1>
      <p className="entry-description">
        Answer a few simple questions. We’ll use South African regional rates
        and standard allowances to prepare a preliminary estimate.
      </p>

      <form
        className="homeowner-form"
        onSubmit={(event) => {
          event.preventDefault();
          generateEstimate(true);
        }}
      >
        <div className="homeowner-input-grid">
          <label htmlFor="house-area">
            House floor area (m²)
            <input
              id="house-area"
              type="number"
              min="20"
              max="1200"
              step="1"
              placeholder="e.g. 160"
              value={form.floorAreaM2}
              onChange={(event) => updateForm("floorAreaM2", event.target.value)}
              required
            />
            <small>Add the floor areas of all storeys together.</small>
          </label>
          <label htmlFor="property-area">
            Property / erf area (m²)
            <input
              id="property-area"
              type="number"
              min="50"
              max="10000"
              step="1"
              placeholder="e.g. 500"
              value={form.propertyAreaM2}
              onChange={(event) => updateForm("propertyAreaM2", event.target.value)}
              required
            />
          </label>
          <label htmlFor="home-storeys">
            Number of storeys
            <select
              id="home-storeys"
              value={form.storeys}
              onChange={(event) => updateForm("storeys", event.target.value)}
            >
              <option value="1">1 storey</option>
              <option value="2">2 storeys</option>
            </select>
          </label>
          <label htmlFor="home-bedrooms">
            Bedrooms
            <input
              id="home-bedrooms"
              type="number"
              min="0"
              max="12"
              step="1"
              placeholder="e.g. 3"
              value={form.bedrooms}
              onChange={(event) => {
                const nextBedrooms = event.target.value;
                setForm((current) => ({
                  ...current,
                  bedrooms: nextBedrooms,
                  cupboardBedrooms:
                    current.cupboardBedrooms === ""
                      ? nextBedrooms
                      : current.cupboardBedrooms,
                }));
              }}
              required
            />
          </label>
          <label htmlFor="home-bathrooms">
            Bathrooms
            <input
              id="home-bathrooms"
              type="number"
              min="1"
              max="10"
              step="1"
              placeholder="e.g. 2"
              value={form.bathrooms}
              onChange={(event) => updateForm("bathrooms", event.target.value)}
              required
            />
          </label>
          <label htmlFor="home-kitchens">
            Kitchens
            <input
              id="home-kitchens"
              type="number"
              min="1"
              max="5"
              step="1"
              value={form.kitchens}
              onChange={(event) => updateForm("kitchens", event.target.value)}
              required
            />
          </label>
          <label htmlFor="home-cupboards">
            Bedrooms with built-in cupboards
            <input
              id="home-cupboards"
              type="number"
              min="0"
              max={Math.max(0, numberValue(form.bedrooms))}
              step="1"
              placeholder="e.g. 3"
              value={form.cupboardBedrooms}
              onChange={(event) => updateForm("cupboardBedrooms", event.target.value)}
              required
            />
            <small>We’ll apply a standard cupboard allowance per bedroom.</small>
          </label>
        </div>

        <div className="homeowner-location">
          <label htmlFor="home-address">Where will you build?</label>
          <input
            id="home-address"
            type="text"
            autoComplete="street-address"
            placeholder="Enter a South African address or latitude, longitude"
            value={address}
            onChange={(event) => {
              setSelectedSite(null);
              setAddress(event.target.value);
            }}
            required
          />
          {suggestions.length > 0 && (
            <div className="location-suggestions" role="listbox" aria-label="Address suggestions">
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selectedSite?.id === item.id}
                  onClick={() => {
                    setSelectedSite(item);
                    setAddress(item.label);
                    setSuggestions([]);
                    setSearchError("");
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          {searchError && <small className="location-note">{searchError}</small>}
          <small className="location-note">
            Public elevation data can flag possible slope, but is too coarse
            to design foundations. The estimate uses a standard preliminary
            foundation allowance until a site survey and soil classification
            are available.
          </small>
        </div>

        <label className="homeowner-region" htmlFor="home-region">
          Region to use if the location cannot be matched
          <select
            id="home-region"
            value={regionId}
            onChange={(event) => setRegionId(event.target.value)}
          >
            {SA_REGIONS.map((region) => (
              <option key={region.id} value={region.id}>
                {region.label}
              </option>
            ))}
          </select>
        </label>

        <section className="homeowner-addons" aria-labelledby="homeowner-addons-title">
          <h2 id="homeowner-addons-title">Are you thinking about any extras?</h2>
          <p>
            These are optional. Choose what you have in mind; you can leave
            anything at “None” if you are not sure yet.
          </p>
          <div className="homeowner-addon-grid">
            <fieldset className="homeowner-addon-card">
              <legend>Swimming pool</legend>
              <label htmlFor="home-pool-type">Pool type</label>
              <select
                id="home-pool-type"
                value={addOns.poolType}
                onChange={(event) => updateAddOn("poolType", event.target.value)}
              >
                <option value="none">No pool</option>
                <option value="fibreglass">Fibreglass shell</option>
                <option value="concrete">Concrete (gunite and marbelite)</option>
              </select>
              {addOns.poolType !== "none" && (
                <>
                  <div className="homeowner-addon-dimensions">
                    <label>
                      Length (m)
                      <input
                        type="number"
                        min="2"
                        max="25"
                        step="0.5"
                        value={addOns.poolLengthM}
                        onChange={(event) =>
                          updateAddOn("poolLengthM", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Width (m)
                      <input
                        type="number"
                        min="1.5"
                        max="15"
                        step="0.5"
                        value={addOns.poolWidthM}
                        onChange={(event) =>
                          updateAddOn("poolWidthM", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Average depth (m)
                      <input
                        type="number"
                        min="0.9"
                        max="2.4"
                        step="0.1"
                        value={addOns.poolAvgDepthM}
                        onChange={(event) =>
                          updateAddOn("poolAvgDepthM", event.target.value)
                        }
                      />
                    </label>
                  </div>
                  <label className="homeowner-addon-check">
                    <input
                      type="checkbox"
                      checked={addOns.includePoolCoping}
                      onChange={(event) =>
                        updateAddOn("includePoolCoping", event.target.checked)
                      }
                    />
                    Include coping around the pool
                  </label>
                  <label className="homeowner-addon-check">
                    <input
                      type="checkbox"
                      checked={addOns.includePoolHeatPump}
                      onChange={(event) =>
                        updateAddOn("includePoolHeatPump", event.target.checked)
                      }
                    />
                    Include a heat pump
                  </label>
                </>
              )}
            </fieldset>

            <fieldset className="homeowner-addon-card">
              <legend>Solar and backup power</legend>
              <label htmlFor="home-solar-package">Choose a package</label>
              <select
                id="home-solar-package"
                value={addOns.solarPackage}
                onChange={(event) =>
                  updateAddOn("solarPackage", event.target.value)
                }
              >
                <option value="none">No solar package</option>
                <option value="hybrid5kva">Entry — 5 kVA hybrid backup</option>
                <option value="hybrid8kva">Mid-size — 8 kVA hybrid backup</option>
                <option value="hybrid12kva">Large — 12 kVA 3-phase backup</option>
              </select>
              <small>
                Package allowances include the listed battery and panel
                quantities shown in the estimate.
              </small>
            </fieldset>

            <fieldset className="homeowner-addon-card">
              <legend>Landscaping</legend>
              <label htmlFor="home-landscape-tier">Garden finish</label>
              <select
                id="home-landscape-tier"
                value={addOns.landscapingTier}
                onChange={(event) =>
                  updateAddOn("landscapingTier", event.target.value)
                }
              >
                <option value="none">No landscaping</option>
                <option value="waterwise">Waterwise plants and gravel</option>
                <option value="lawnGarden">Lawn, garden beds and drip irrigation</option>
                <option value="architectural">
                  Full garden, trees and automatic irrigation
                </option>
              </select>
              {addOns.landscapingTier !== "none" && (
                <label htmlFor="home-landscape-area">
                  Approximate garden area (m²)
                  <input
                    id="home-landscape-area"
                    type="number"
                    min="5"
                    max={numberValue(form.propertyAreaM2) || 10000}
                    step="5"
                    value={addOns.landscapingAreaM2}
                    onChange={(event) =>
                      updateAddOn("landscapingAreaM2", event.target.value)
                    }
                  />
                </label>
              )}
            </fieldset>

            <fieldset className="homeowner-addon-card">
              <legend>Boundary and security</legend>
              <label htmlFor="home-boundary-type">Boundary wall or fence</label>
              <select
                id="home-boundary-type"
                value={addOns.boundaryWallType}
                onChange={(event) =>
                  updateAddOn("boundaryWallType", event.target.value)
                }
              >
                <option value="none">No boundary wall or fence</option>
                <option value="vibracrete">Precast vibracrete</option>
                <option value="plasteredBrick">1.8 m plastered brick wall</option>
                <option value="clearVu">ClearVu security fence</option>
                <option value="upvc">uPVC fencing</option>
              </select>
              {(addOns.boundaryWallType !== "none" ||
                addOns.electricFenceEnabled) && (
                <>
                  <label htmlFor="home-fence-length">
                    Approximate boundary length (m)
                    <input
                      id="home-fence-length"
                      type="number"
                      min="1"
                      max="1000"
                      step="1"
                      placeholder={(
                        4 * Math.sqrt(numberValue(form.propertyAreaM2))
                      ).toFixed(0)}
                      value={addOns.fenceLengthM}
                      onChange={(event) =>
                        updateAddOn("fenceLengthM", event.target.value)
                      }
                    />
                    <small>
                      Leave blank to estimate from a square plot; edit this if
                      you know your erf boundary length.
                    </small>
                  </label>
                  {addOns.boundaryWallType !== "none" && (
                    <label className="homeowner-addon-check">
                      <input
                        type="checkbox"
                        checked={addOns.includeDrivewayGate}
                        onChange={(event) =>
                          updateAddOn("includeDrivewayGate", event.target.checked)
                        }
                      />
                      Include an automated driveway gate
                    </label>
                  )}
                </>
              )}
              <label className="homeowner-addon-check">
                <input
                  type="checkbox"
                  checked={addOns.electricFenceEnabled}
                  onChange={(event) =>
                    updateAddOn("electricFenceEnabled", event.target.checked)
                  }
                />
                Add electric fencing
              </label>
              <label htmlFor="home-camera-count">CCTV cameras</label>
              <select
                id="home-camera-count"
                value={addOns.securityCameraCount}
                onChange={(event) =>
                  updateAddOn("securityCameraCount", event.target.value)
                }
              >
                <option value="0">No cameras</option>
                <option value="2">2 cameras</option>
                <option value="4">4 cameras</option>
                <option value="6">6 cameras</option>
              </select>
              <small>
                Electric fencing and CCTV use provisional supply and
                installation allowances. A security installer must confirm
                equipment, site requirements and current prices.
              </small>
            </fieldset>
          </div>
        </section>

        {topographyError && (
          <p className="entry-error" role="alert">{topographyError}</p>
        )}

        <div className="homeowner-actions">
          <button type="submit" disabled={busy || !address.trim()}>
            {busy ? "Checking location and costing..." : "Check location & create estimate"}
          </button>
          {topographyError && (
            <button
              type="button"
              className="entry-secondary"
              disabled={busy}
              onClick={() => generateEstimate(false)}
            >
              Continue without terrain check
            </button>
          )}
        </div>
      </form>

      <p className="estimate-disclaimer">
        The result is a planning estimate only. A few basic inputs cannot
        determine an exact construction price or certify compliance. Final
        quantities, soil conditions, engineering, specifications, approvals,
        and current NHBRC requirements need professional review.
      </p>
    </section>
  );
}
