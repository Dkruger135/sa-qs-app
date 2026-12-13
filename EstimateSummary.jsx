import { useState } from "react";
import { formatZar, formatZarUnitRate } from "../data/prices";
import MaterialsTakeoff from "./MaterialsTakeoff";

function formatQuantity(quantity) {
  return Number(quantity).toLocaleString("en-ZA", {
    maximumFractionDigits: 2,
  });
}

function splitLine(label, item) {
  const total = item?.totalCost ?? item?.cost ?? 0;
  const labour = item?.labourCost ?? 0;
  const mat = item?.materialCost ?? total - labour;
  const pdfLine = `${label}: ${formatZar(total)} (Mat: ${formatZar(mat)} | Lab: ${formatZar(labour)})`;
  return (
    <div
      role="row"
      className="estimate-cost-row"
      data-pdf-line={pdfLine}
    >
      <span role="cell" className="estimate-cost-label">{label}</span>
      <span role="cell" className="estimate-cost-cell" data-label="Materials">
        <small>Materials</small>{formatZar(mat)}
      </span>
      <span role="cell" className="estimate-cost-cell" data-label="Labour">
        <small>Labour</small>{formatZar(labour)}
      </span>
      <strong role="cell" className="estimate-cost-cell estimate-cost-total" data-label="Total">
        <small>Total</small>{formatZar(total)}
      </strong>
    </div>
  );
}

export default function EstimateSummary({
  estimate,
  includeVatByDefault = false,
  includeVat: includeVatProp,
  onChangeIncludeVat,
  projectState,
  builderCommercials,
}) {
  const [localIncludeVat, setLocalIncludeVat] = useState(includeVatByDefault);
  const includeVat = includeVatProp ?? localIncludeVat;
  function changeIncludeVat(nextValue) {
    if (onChangeIncludeVat) onChangeIncludeVat(nextValue);
    else setLocalIncludeVat(nextValue);
  }

  const {
    geometry,
    preliminaries,
    demolition,
    earthworks,
    rebar,
    foundationWalls,
    surfaceBed,
    openings,
    wetWorks,
    structural,
    roofing,
    plumbing,
    electrical,
    plasterPaint,
    ceilings,
    flooring,
    cupboards,
    secondFix,
    externalWorks,
    extras,
    constructionWaste,
    management,
    subtotal,
    contingency,
    total,
  } = estimate;

  const allStages = [
    preliminaries,
    demolition,
    earthworks,
    rebar,
    foundationWalls,
    surfaceBed,
    wetWorks,
    openings,
    structural,
    roofing,
    plumbing,
    electrical,
    plasterPaint,
    ceilings,
    flooring,
    cupboards,
    secondFix,
    externalWorks,
    extras,
    constructionWaste,
    management,
  ];

  const totalLabour = allStages.reduce((sum, s) => sum + (s?.labourCost ?? 0), 0);
  const baseSubtotal = subtotal ?? Math.max(0, total - contingency);
  const totalMaterials = Math.max(0, baseSubtotal - totalLabour);
  const skipCost = demolition.rubbleRemovalMethod === "skip" ? demolition.skipCost ?? 0 : 0;
  const rubbleRemovalCost =
    demolition.rubbleRemovalMethod === "cartAway"
      ? demolition.rubbleRemovalCost ?? 0
      : 0;
  const demolitionWorkEstimate = {
    ...demolition,
    materialCost: Math.max(0, demolition.materialCost - skipCost - rubbleRemovalCost),
    totalCost: Math.max(0, demolition.totalCost - skipCost - rubbleRemovalCost),
  };
  const skipEstimate = {
    materialCost: skipCost,
    labourCost: 0,
    totalCost: skipCost,
  };
  const rubbleRemovalEstimate = {
    materialCost: rubbleRemovalCost,
    labourCost: 0,
    totalCost: rubbleRemovalCost,
  };
  const constructionWasteSkipEstimate = {
    materialCost: constructionWaste?.skipCost ?? 0,
    labourCost: 0,
    totalCost: constructionWaste?.skipCost ?? 0,
  };
  const constructionWasteLoadingEstimate = {
    materialCost: 0,
    labourCost: constructionWaste?.loadingCost ?? 0,
    totalCost: constructionWaste?.loadingCost ?? 0,
  };
  const materialWasteEstimate = {
    materialCost: constructionWaste?.materialWasteCost ?? 0,
    labourCost: 0,
    totalCost: constructionWaste?.materialWasteCost ?? 0,
  };

  const areaM2 = Math.max(0, Number(geometry?.areaM2) || 0);
  const vatAmount = includeVat ? total * 0.15 : 0;
  const displayTotal = total + vatAmount;

  // Exact match: avgTotalPerM2 * areaM2 === displayTotal
  const avgTotalPerM2 = areaM2 > 0 ? displayTotal / areaM2 : 0;

  // Core build rate (excl. external works, demolition & extras)
  const nonCoreSubtotal =
    (externalWorks?.totalCost ?? 0) +
    (demolition?.totalCost ?? 0) +
    (extras?.totalCost ?? 0) +
    (constructionWaste?.totalCost ?? 0);
  const coreWithCont = Math.max(0, baseSubtotal - nonCoreSubtotal) * 1.12;
  const coreDisplay = includeVat ? coreWithCont * 1.15 : coreWithCont;
  const avgCorePerM2 = areaM2 > 0 ? coreDisplay / areaM2 : 0;
  const managerRatesMissing =
    management?.siteManagerPercent == null &&
    management?.projectManagerPercent == null;
  const builderCostBase = total ?? 0;
  const builderProfit =
    builderCommercials == null
      ? 0
      : builderCostBase * (builderCommercials.profitPct / 100);
  const builderAfterProfit = builderCostBase + builderProfit;
  const builderPreliminaries =
    builderCommercials == null
      ? 0
      : builderAfterProfit * (builderCommercials.prelimPct / 100);
  const builderQuoteExVat = builderAfterProfit + builderPreliminaries;
  const builderQuoteVat =
    builderCommercials?.includeVat ? builderQuoteExVat * 0.15 : 0;
  const builderQuoteTotal = builderQuoteExVat + builderQuoteVat;

  return (
    <>
      <section>
      <h2>Quantities &amp; Estimate</h2>
      <p className="estimate-disclaimer">
        Indicative budget estimate using simplified quantities and regional default rates—not a
        measured or certified tender BOQ. Confirm specifications, site conditions and quantities
        against approved drawings, and replace budget rates with current local quotations before
        procurement. Obtain registered QS and design-professional review.
      </p>
      {constructionWaste?.totalCost > 0 && (
        <p className="estimate-quantity-card">
          <strong>New-build material waste:</strong> {constructionWaste.materialWastePercent}% minimum allowance;{" "}
          {formatQuantity(constructionWaste.wasteMassKg)} kg estimated waste mass,{" "}
          {formatQuantity(constructionWaste.wasteVolumeM3)} m³ loose waste,{" "}
          {constructionWaste.skipCount} × {constructionWaste.skipCapacityM3} m³ skips (
          {formatZar(constructionWaste.skipCost)} hire and dump); loading labour{" "}
          {formatZar(constructionWaste.loadingCost)}.
          {constructionWaste.unweightedMaterials.length > 0 && (
            <small className="estimate-quantity-detail">
              Weight estimates are incomplete for:{" "}
              {constructionWaste.unweightedMaterials.join(", ")}. Skip volume and
              disposal cost may be understated; confirm unit weights and density.
            </small>
          )}
        </p>
      )}
      <p className="estimate-quantity-card">
        <strong>Site / project management:</strong>{" "}
        {managerRatesMissing
          ? "No verified regional rates entered; management cost is excluded."
          : [
              management.siteManagerPercent != null
                ? `site manager ${management.siteManagerPercent}% (${formatZar(management.siteManagerCost)})`
                : null,
              management.projectManagerPercent != null
                ? `project manager ${management.projectManagerPercent}% (${formatZar(management.projectManagerCost)})`
                : null,
            ]
              .filter(Boolean)
              .join("; ")}
        {!managerRatesMissing && (
          <small className="estimate-quantity-detail">
            {management.missingRates?.length > 0
              ? `No verified rate entered for ${management.missingRates.join(" and ")}; that cost is excluded. `
              : ""}
            Applied to the estimated build cost for this region
            {management.source
              ? `; source: ${management.source}`
              : "; rate source not recorded"}
            {management.verifiedOn
              ? `; verified ${management.verifiedOn}`
              : "; verification date not recorded"}
            . Confirm this project allowance before quoting.
          </small>
        )}
      </p>
      <h3 className="estimate-subheading">Estimated quantities</h3>
      <div className="estimate-quantity-grid" role="list">
        <p className="estimate-quantity-card" role="listitem">
          <strong>Total Floor Area:</strong> {areaM2.toFixed(1)} m² ({geometry?.planShape || "rectangle"}),{" "}
          {(geometry?.perimeterM || 0).toFixed(1)} m perimeter
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Site Clearing &amp; Topsoil:</strong> {preliminaries.clearedAreaM2} m² cleared,{" "}
          {preliminaries.topsoilBulkedM3} m³ topsoil
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Demolition &amp; Rubble:</strong> {demolition.neatRubbleM3} m³ generated;{" "}
          {demolition.bulkedRubbleM3} m³ after bulking; {demolition.rubbleWasteM3} m³ waste (
          {demolition.rubbleWastePercent}%); {demolition.rubbleRemovalM3} m³ to remove.
          <small className="estimate-quantity-detail">
            Selected method:{" "}
            {demolition.rubbleRemovalMethod === "cartAway"
              ? `cart-away, ${demolition.rubbleRemovalM3} m³ at ${formatZarUnitRate(demolition.rubbleCartAwayRate)}/m³ (${formatZar(demolition.rubbleRemovalCost)})`
              : `${demolition.skips6m3} × 6 m³ skips at ${formatZarUnitRate(demolition.skip6m3Rate)} (${formatZar(demolition.skipCost)})`}
            . The alternative is shown for comparison but is not included in the estimate total.
          </small>
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Earthworks &amp; Footing:</strong> {earthworks.stepCount} steps,{" "}
          {earthworks.neatExcavationM3} m³ dug, {earthworks.footingConcreteM3} m³ 20 MPa concrete
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Foundation Steel &amp; Slab:</strong> {rebar.totalMassKg} kg rebar,{" "}
          {surfaceBed.slabConcreteM3} m³ 25 MPa slab, {surfaceBed.meshSheets} Ref 193 sheets
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Masonry &amp; Openings:</strong>{" "}
          {(foundationWalls.bricksNeeded + wetWorks.bricksNeeded).toLocaleString("en-ZA")} bricks,{" "}
          {openings.doorCount} doors, {openings.windowCount} windows ({openings.windowAreaM2} m²)
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Roof &amp; Services:</strong> {roofing.roofAreaM2} m² roof ({roofing.trussCount} trusses),{" "}
          {plumbing.wetPoints} wet pts, {electrical.totalPoints} elec pts
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Internal Plaster &amp; Paint:</strong> {plasterPaint.internalWallM2} m² (Mat:{" "}
          {formatZar(plasterPaint.internalMaterialCost)} | Lab:{" "}
          {formatZar(plasterPaint.internalLabourCost)})
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>External Finish ({plasterPaint.externalPlasterType}):</strong>{" "}
          {plasterPaint.externalWallM2} m² (Mat: {formatZar(plasterPaint.externalMaterialCost)} | Lab:{" "}
          {formatZar(plasterPaint.externalLabourCost)})
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Ceilings, Floors &amp; Cupboards:</strong> {ceilings.boards} boards,{" "}
          {flooring.tiledArea} m² floor, {cupboards.cupboardLm}m cupboards ({cupboards.countertopM2} m² top)
        </p>
        <p className="estimate-quantity-card" role="listitem">
          <strong>Swimming Pool:</strong>{" "}
          {externalWorks.poolType && externalWorks.poolType !== "none"
            ? `${externalWorks.poolType} (${externalWorks.poolAreaM2} m², ${externalWorks.poolExcavationM3} m³ dig) — ${formatZar(externalWorks.poolCost)}`
            : "None selected"}
        </p>
      </div>
      <hr />
      <h3 className="estimate-subheading">Cost breakdown</h3>
      <div className="estimate-cost-table" role="table" aria-label="Estimated trade costs">
        <div className="estimate-cost-header" role="row">
          <span role="columnheader">Trade / stage</span>
          <span role="columnheader">Materials</span>
          <span role="columnheader">Labour</span>
          <span role="columnheader">Total</span>
        </div>
        {splitLine("Site Prep & P&Gs", preliminaries)}
        {splitLine("Demolition & Alterations (excl. rubble disposal)", demolitionWorkEstimate)}
        {splitLine("6 m³ Skip Hire & Landfill", skipEstimate)}
        {splitLine("Rubble Cart-Away & Tipping", rubbleRemovalEstimate)}
        {constructionWaste?.materialWasteCost > 0 &&
          splitLine("New-Build Materials Waste Allowance", materialWasteEstimate)}
        {constructionWaste?.skipCost > 0 &&
          splitLine(
            `${constructionWaste.skipCapacityM3} m³ Construction Skip Hire & Dump`,
            constructionWasteSkipEstimate
          )}
        {constructionWaste?.loadingCost > 0 &&
          splitLine("Load Construction Waste", constructionWasteLoadingEstimate)}
        {management?.totalCost > 0 &&
          splitLine("Site & Project Management Allowance", management)}
        {splitLine("Earthworks & Footings", earthworks)}
        {splitLine("Foundation Steel", rebar)}
        {splitLine("Substructure Walls", foundationWalls)}
        {splitLine("Surface Bed / Slab", surfaceBed)}
        {splitLine("Superstructure Walls", wetWorks)}
        {splitLine("Doors, Windows & Lintels", openings)}
        {splitLine("Ring Beams, Cols & Slabs", structural)}
        {splitLine("Roofing", roofing)}
        {splitLine("Plumbing First Fix", plumbing)}
        {splitLine("Electrical First Fix", electrical)}
        {splitLine("Plaster & Paint (Int + Ext)", plasterPaint)}
        {splitLine("Ceilings & Insulation", ceilings)}
        {splitLine("Flooring & Skirting", flooring)}
        {splitLine("Cupboards & Countertops", cupboards)}
        {splitLine("Second Fix (Sanitary & Trim)", secondFix)}
        {splitLine("External Works (incl. Pool)", externalWorks)}
        {splitLine("Extras (UFH / AC / Solar / Garage)", extras)}
      </div>
      <hr />
      <div className="estimate-financial-summary">
        <p>
          <strong>Total Materials &amp; Supply:</strong> {formatZar(totalMaterials)}
        </p>
        <p>
          <strong>Total Labour:</strong> {formatZar(totalLabour)}
        </p>
        <p>
          <strong>Contingency (12%):</strong> {formatZar(contingency)}
        </p>
        {includeVat && (
          <p>
            <strong>VAT (15%):</strong> {formatZar(vatAmount)}
          </p>
        )}
        <p>
          <strong>Price / m² (Estimated Total ÷ {areaM2.toFixed(1)} m²):</strong>{" "}
          {formatZar(avgTotalPerM2)} / m²
        </p>
        <p>
          <strong>Core Build / m² (excl. Externals, Demo &amp; Extras):</strong>{" "}
          {formatZar(avgCorePerM2)} / m²
        </p>
      </div>
      <label style={{ display: "inline-flex", marginTop: 6 }}>
        <input
          type="checkbox"
          checked={includeVat}
          onChange={(e) => changeIncludeVat(e.target.checked)}
        />
        Include 15% SA VAT
      </label>
      <h3>Estimated Total: {formatZar(displayTotal)}</h3>
      {builderCommercials != null && (
        <div className="builder-quote-summary">
          <h3>Builder Client Quote (Indicative)</h3>
          <p>
            Estimated build cost including contingency:{" "}
            <strong>{formatZar(builderCostBase)}</strong>
          </p>
          <p>
            Profit markup ({builderCommercials.profitPct}% of cost):{" "}
            <strong>{formatZar(builderProfit)}</strong>
          </p>
          <p>
            Preliminaries &amp; general ({builderCommercials.prelimPct}% after markup):{" "}
            <strong>{formatZar(builderPreliminaries)}</strong>
          </p>
          <p>
            Client quote excluding VAT: <strong>{formatZar(builderQuoteExVat)}</strong>
          </p>
          {builderCommercials.includeVat && (
            <p>
              VAT (15%): <strong>{formatZar(builderQuoteVat)}</strong>
            </p>
          )}
          <p>
            <strong>
              Indicative client quote{" "}
              {builderCommercials.includeVat ? "including" : "excluding"} VAT:{" "}
              {formatZar(builderQuoteTotal)}
            </strong>
          </p>
          <p className="estimate-disclaimer">
            This is a preliminary quote calculation, not a standard or legally
            prescribed margin. Confirm exclusions, contract terms, tax treatment,
            rates and quantities before issuing a client offer.
          </p>
        </div>
      )}
      </section>
      <MaterialsTakeoff estimate={estimate} projectState={projectState} />
    </>
  );
}
