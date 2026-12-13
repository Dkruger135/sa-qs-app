export const ASAQS_TRADE_MAP = Array.of(
  { trade: "Site Prep & P&Gs", asaqs: "Section 1 — Preliminaries", sans: "SANS 10400-A / NHBRC" },
  { trade: "Demolition & Alterations", asaqs: "Section 2 — Alterations", sans: "SANS 10400-A / D" },
  { trade: "Earthworks & Footings", asaqs: "Section 3 — Earthworks", sans: "SANS 1200 D / DA" },
  { trade: "Concrete, Formwork & Rebar", asaqs: "Section 4 — Concrete, Formwork & Reinforcement", sans: "SANS 1200 G / SANS 282" },
  { trade: "Brickwork & Masonry", asaqs: "Section 5 — Masonry", sans: "SANS 10400-K" },
  { trade: "Roofing & Waterproofing", asaqs: "Section 6–7 — Waterproofing & Carpentry", sans: "SANS 10400-L" },
  { trade: "Doors, Windows & Glazing", asaqs: "Section 9–11 — Metalwork & Glazing", sans: "SANS 10400-N / XA" },
  { trade: "Plaster, Ceilings, Floors & Paint", asaqs: "Section 12–15 — Finishes & Painting", sans: "SANS 10400-XA" },
  { trade: "Plumbing & Drainage", asaqs: "Section 16 — Plumbing & Drainage", sans: "SANS 10252 / 10254" },
  { trade: "Electrical & Solar", asaqs: "Section 17 — Electrical Installations", sans: "SANS 10142-1" },
  { trade: "External Works & Pool", asaqs: "Section 18 — External Works", sans: "SANS 10400-D" }
);

export function buildStandardsAudit(estimate, projectState = {}) {
  const areaM2 = Math.max(0, Number(estimate?.geometry?.areaM2) || 0);
  const windowAreaM2 = Math.max(0, Number(estimate?.openings?.windowAreaM2) || 0);
  const glazingRatioPct = areaM2 > 0 ? +((windowAreaM2 / areaM2) * 100).toFixed(1) : 0;

  const finishes = projectState.finishes || {};
  const plumbing = projectState.plumbing || {};
  const externalWorks = projectState.externalWorks || {};
  const extras = projectState.room?.extras || {};

  const hasInsulation = Boolean(finishes.includeCeilingInsulation);
  const hasRenewableHotWater =
    plumbing.geyserType === "solar" ||
    (extras.solarPackage && extras.solarPackage !== "none");
  const hasPool =
    externalWorks.poolType === "concrete" || externalWorks.poolType === "fibreglass";

  const checks = Array.of(
    {
      code: "SANS 10400-XA",
      title: "Fenestration (glazing-to-floor ratio)",
      status:
        areaM2 === 0
          ? "Pending"
          : glazingRatioPct <= 15
            ? "Within 15% deemed-to-satisfy"
            : "Verify rational design",
      detail:
        areaM2 === 0
          ? "Enter floor area or upload a plan to check glazing ratio."
          : `${windowAreaM2.toFixed(1)} m² glazing on ${areaM2.toFixed(1)} m² floor (${glazingRatioPct}%).`,
    },
    {
      code: "SANS 10400-XA",
      title: "Ceiling insulation & hot-water efficiency",
      status:
        areaM2 === 0
          ? "Pending"
          : hasInsulation && hasRenewableHotWater
            ? "Included in estimate"
            : "Review spec",
      detail: `Insulation: ${hasInsulation ? "Yes" : "Off"} | Solar/heat-pump water or PV: ${hasRenewableHotWater ? "Yes" : "Off"}.`,
    },
    {
      code: "SANS 10400-D",
      title: "Swimming pool safety barrier",
      status: hasPool ? "Allow fence/cover" : "Not applicable",
      detail: hasPool
        ? "Ensure compliant pool enclosure or safety cover is allowed before handover."
        : "No swimming pool selected.",
    },
    {
      code: "SANS 282 / NHBRC",
      title: "Rebar schedule & statutory sign-off",
      status: "Competent person required",
      detail:
        "Pre-submission estimate check only. Final plans, soil classification, and certificates require registered professionals.",
    }
  );

  return { glazingRatioPct, checks };
}

export function buildStageCashflow(totalInclContingency, retentionPct = 10) {
  const contractSum = Math.max(0, Number(totalInclContingency) || 0);
  const retRate = Math.max(0, Math.min(20, Number(retentionPct) || 0)) / 100;

  const milestones = Array.of(
    { stage: "1. Site Setup & Substructure", weight: 0.18 },
    { stage: "2. Superstructure Brickwork", weight: 0.2 },
    { stage: "3. Roof Structure & Covering", weight: 0.16 },
    { stage: "4. First-Fix Plumbing & Electrical", weight: 0.14 },
    { stage: "5. Plaster, Ceilings, Floors & Joinery", weight: 0.2 },
    { stage: "6. Practical Completion & Externals", weight: 0.12 }
  );

  let cumulativeGross = 0;
  return milestones.map((m, idx) => {
    const grossDraw = contractSum * m.weight;
    cumulativeGross += grossDraw;
    // Standard JBCC-style step-down: half of retention released at practical completion
    const heldRate = idx === milestones.length - 1 ? retRate / 2 : retRate;
    const retentionHeld = grossDraw * heldRate;
    const netPayable = grossDraw - retentionHeld;

    return {
      stage: m.stage,
      pct: Math.round(m.weight * 100),
      grossDraw,
      retentionHeld,
      netPayable,
      cumulativeGross,
    };
  });
}
