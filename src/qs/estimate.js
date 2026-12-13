import { getFootprintMetrics } from "./geometry";
import { calculatePreliminaries } from "./preliminaries";
import { calculateDemolition } from "./demolition";
import { calculateEarthworks } from "./earthworks";
import { calculateRebar } from "./rebar";
import { calculateFoundationWalls } from "./foundationWalls";
import { calculateSurfaceBed } from "./surfaceBed";
import { calculateOpenings } from "./openings";
import { calculateWetWorks } from "./wetWorks";
import { calculateStructuralConcrete } from "./structuralConcrete";
import { calculateRoofing } from "./roofing";
import { calculatePlumbing } from "./plumbing";
import { calculateElectrical } from "./electrical";
import { calculatePlasterPaint } from "./plasterPaint";
import { calculateCeilings } from "./ceilings";
import { calculateFlooring } from "./flooring";
import { calculateCupboards } from "./cupboards";
import { calculateSecondFix } from "./secondFix";
import { calculateExternalWorks } from "./externalWorks";
import { calculateExtras } from "./extras";
import { calculateConstructionWaste } from "./constructionWaste";

export function buildEstimate(project, prices) {
  const {
    room,
    preliminaries,
    earthworks,
    rebar,
    foundationWalls,
    surfaceBed,
    openings,
    structural,
    roof,
    plumbing,
    electrical,
    finishes,
    secondFix,
    externalWorks,
    extras,
  } = project;

  const storeys = Math.max(
    1,
    Math.min(30, Math.round(Number(project.storeys ?? room.storeys) || 1))
  );
  const storeyRoom = { ...room, storeys };
  const geo = getFootprintMetrics(storeyRoom);
  const measuredRoom = {
    ...storeyRoom,
    trueFloorAreaM2: geo.areaM2,
    trueFootprintAreaM2: geo.footprintAreaM2,
  };
  const disc = Math.max(0, (geo.perimeterM / 2) ** 2 - 4 * geo.footprintAreaM2);
  const eqLength = +((geo.perimeterM / 2 + Math.sqrt(disc)) / 2).toFixed(3);
  const eqWidth =
    eqLength > 0 ? +(geo.footprintAreaM2 / eqLength).toFixed(3) : room.width;
  const effectiveRoom = geo.complexShape
    ? { ...measuredRoom, length: eqLength, width: eqWidth }
    : measuredRoom;

  const effectiveEarthworks =
    geo.complexShape && !(Number(earthworks.trenchLength) > 0)
      ? { ...earthworks, trenchLength: geo.perimeterM }
      : earthworks;

  const prelim = calculatePreliminaries(preliminaries, effectiveRoom, prices);
  const demo = calculateDemolition(room.demolition, prices);
  const earth = calculateEarthworks(
    effectiveEarthworks,
    prices,
    foundationWalls.wallType
  );
  const combinedEarthworks = { ...effectiveEarthworks, ...earth };
  const steel = calculateRebar(rebar, combinedEarthworks, prices);
  const fdnWalls = calculateFoundationWalls(foundationWalls, combinedEarthworks, prices);
  const slab = calculateSurfaceBed(surfaceBed, effectiveRoom, prices);
  const open = calculateOpenings(openings, prices);
  const wetWorks = calculateWetWorks(effectiveRoom, open, prices);
  const struct = calculateStructuralConcrete(structural, effectiveRoom, prices);
  const roofing = calculateRoofing(
    roof,
    effectiveRoom,
    prices,
    geo.shapeRoofWaste
  );
  const plumb = calculatePlumbing(plumbing, prices);
  const elec = calculateElectrical(electrical, prices);
  const plasterPaint = calculatePlasterPaint(finishes, wetWorks, prices);
  const ceilings = calculateCeilings(finishes, effectiveRoom, prices);
  const flooring = calculateFlooring(effectiveRoom, prices, open);
  const cupboards = calculateCupboards(effectiveRoom, prices);
  const secFix = calculateSecondFix(secondFix, elec, prices);
  const extWorks = calculateExternalWorks(externalWorks, prices);
  const extUpgrades = calculateExtras(extras || room.extras, prices);
  const estimateStages = {
    preliminaries: prelim,
    demolition: demo,
    earthworks: earth,
    rebar: steel,
    foundationWalls: fdnWalls,
    surfaceBed: slab,
    openings: open,
    wetWorks,
    structural: struct,
    roofing,
    plumbing: plumb,
    electrical: elec,
    plasterPaint,
    ceilings,
    flooring,
    cupboards,
    secondFix: secFix,
    externalWorks: extWorks,
    extras: extUpgrades,
  };
  const constructionWaste = calculateConstructionWaste(
    estimateStages,
    project,
    prices
  );

  const tradeSubtotal =
    prelim.totalCost +
    demo.totalCost +
    earth.totalCost +
    steel.totalCost +
    fdnWalls.totalCost +
    slab.totalCost +
    open.totalCost +
    wetWorks.materialCost +
    wetWorks.labourCost +
    struct.totalCost +
    roofing.totalCost +
    plumb.totalCost +
    elec.totalCost +
    plasterPaint.totalCost +
    ceilings.totalCost +
    flooring.cost +
    cupboards.cost +
    secFix.totalCost +
    extWorks.totalCost +
    extUpgrades.totalCost +
    constructionWaste.totalCost;

  const regionalManagementRates =
    project.managementRates?.[project.regionId] || {};
  const siteManagerPercent =
    regionalManagementRates.siteManagerPct == null
      ? null
      : Number(regionalManagementRates.siteManagerPct);
  const projectManagerPercent =
    regionalManagementRates.projectManagerPct == null
      ? null
      : Number(regionalManagementRates.projectManagerPct);
  const siteManagerCost =
    siteManagerPercent == null ? 0 : tradeSubtotal * (siteManagerPercent / 100);
  const projectManagerCost =
    projectManagerPercent == null
      ? 0
      : tradeSubtotal * (projectManagerPercent / 100);
  const missingRates = [
    ...(siteManagerPercent == null ? ["site manager"] : []),
    ...(projectManagerPercent == null ? ["project manager"] : []),
  ];
  const management = {
    regionId: project.regionId || null,
    siteManagerPercent,
    projectManagerPercent,
    siteManagerCost,
    projectManagerCost,
    source: regionalManagementRates.source || "",
    verifiedOn: regionalManagementRates.verifiedOn || "",
    missingRates,
    materialCost: 0,
    labourCost: siteManagerCost + projectManagerCost,
    totalCost: siteManagerCost + projectManagerCost,
  };
  const subtotal = tradeSubtotal + management.totalCost;
  const contingency = subtotal * 0.12;
  const total = subtotal + contingency;

  return {
    geometry: geo,
    preliminaries: prelim,
    demolition: demo,
    earthworks: earth,
    rebar: steel,
    foundationWalls: fdnWalls,
    surfaceBed: slab,
    openings: open,
    wetWorks,
    structural: struct,
    roofing,
    plumbing: plumb,
    electrical: elec,
    plasterPaint,
    ceilings,
    flooring,
    cupboards,
    secondFix: secFix,
    externalWorks: extWorks,
    extras: extUpgrades,
    constructionWaste,
    management,
    subtotal,
    contingency,
    total,
  };
}
