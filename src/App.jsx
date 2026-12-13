import { useEffect, useState } from "react";
import { DEFAULT_PRICES } from "./data/prices";
import { applyRegionToPrices } from "./data/regions";
import {
  emptyManagementRates,
  loadManagementRates,
  saveManagementRates,
} from "./data/managementRates";
import { SA_REGIONS } from "./data/regions";
import * as D from "./data/defaults";
import { buildTradeStages } from "./data/tradeStages";
import { buildEstimate } from "./qs/estimate";
import { applyFullPlanData } from "./qs/planMapper";
import { fillMissingPlanDefaults } from "./qs/planGapDefaults";
import { applyHousePreset } from "./qs/housePreset";
import { generateStarterRooms, normalizeRoom } from "./qs/roomSchedule";
import { rateForBoqItem, sectionFromCode } from "./qs/boqRates";
import { supabase } from "./lib/supabaseClient";
import KanvisBrand from "./components/KanvisBrand";
import GuidedEstimator from "./components/GuidedEstimator";
import EntryGate from "./components/EntryGate";
import HomeownerEstimator from "./components/HomeownerEstimator";

export default function App() {
  const [userSession, setUserSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [authError, setAuthError] = useState("");
  const [projectType, setProjectType] = useState("newBuild");
  const [preliminaries, setPreliminaries] = useState(D.INITIAL_PRELIMINARIES);
  const [earthworks, setEarthworks] = useState(D.INITIAL_EARTHWORKS);
  const [rebar, setRebar] = useState(D.INITIAL_REBAR);
  const [foundationWalls, setFoundationWalls] = useState(D.INITIAL_FOUNDATION_WALLS);
  const [surfaceBed, setSurfaceBed] = useState(D.INITIAL_SURFACE_BED);
  const [openings, setOpenings] = useState(D.INITIAL_OPENINGS);
  const [structural, setStructural] = useState(D.INITIAL_STRUCTURAL);
  const [roof, setRoof] = useState(D.INITIAL_ROOF);
  const [plumbing, setPlumbing] = useState(D.INITIAL_PLUMBING);
  const [electrical, setElectrical] = useState(D.INITIAL_ELECTRICAL);
  const [finishes, setFinishes] = useState(D.INITIAL_FINISHES);
  const [secondFix, setSecondFix] = useState(D.INITIAL_SECOND_FIX);
  const [externalWorks, setExternalWorks] = useState(D.INITIAL_EXTERNAL_WORKS);
  const [room, setRoom] = useState(D.INITIAL_ROOM);
  const [prices, setPrices] = useState(
    () => applyRegionToPrices(DEFAULT_PRICES, "wc-metro").prices
  );
  const [regionId, setRegionId] = useState("wc-metro");
  const [managementRates, setManagementRates] = useState(loadManagementRates);
  const [managementRatesSaved, setManagementRatesSaved] = useState(true);
  const [managementRatesUserId, setManagementRatesUserId] = useState("");
  const [managementRatesDirty, setManagementRatesDirty] = useState(false);
  const [managementRatesStatus, setManagementRatesStatus] = useState("");
  const [planFile, setPlanFile] = useState(null);
  const [planDocuments, setPlanDocuments] = useState([]);
  const [boqItems, setBoqItems] = useState(Array.of());
  const [rooms, setRooms] = useState(Array.of());
  const [appliedDefaults, setAppliedDefaults] = useState(Array.of());
  const [lastExtracted, setLastExtracted] = useState(null);
  const [floors, setFloors] = useState(1);

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    let cancelled = false;
    async function restoreSession() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (data.session) {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("username, role, requested_role")
            .eq("id", data.session.user.id)
            .single();
          if (profileError) {
            throw new Error(
              "Your account profile could not be loaded. Confirm the Supabase migration has been applied."
            );
          }
          if (!cancelled) {
            setUserSession({
              username: profile.username || data.session.user.email,
              role: profile.role,
              requestedRole: profile.requested_role,
              authProvider: "supabase",
              userId: data.session.user.id,
            });
          }
        }
      } catch (error) {
        if (!cancelled) {
          setAuthError(
            error instanceof Error
              ? error.message
              : "Could not restore your sign-in. Please sign in again."
          );
        }
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!supabase || userSession?.authProvider !== "supabase") {
      return undefined;
    }

    let cancelled = false;

    async function loadCloudRates() {
      const { data, error } = await supabase
        .from("regional_management_rates")
        .select(
          "region_id, site_manager_pct, project_manager_pct, source, verified_on"
        );
      if (error) throw error;

      const nextRates = emptyManagementRates();
      for (const row of data || []) {
        if (!nextRates[row.region_id]) continue;
        nextRates[row.region_id] = {
          siteManagerPct: row.site_manager_pct,
          projectManagerPct: row.project_manager_pct,
          source: row.source || "",
          verifiedOn: row.verified_on || "",
        };
      }
      if (cancelled) return;

      setManagementRates(nextRates);
      setManagementRatesSaved(true);
      setManagementRatesDirty(false);
      setManagementRatesUserId(userSession.userId);
      const hasRates = Object.values(nextRates).some(
        (rate) =>
          rate.siteManagerPct !== null || rate.projectManagerPct !== null
      );
      setManagementRatesStatus(
        hasRates
          ? "Regional management rates loaded from the secured database."
          : "No verified regional management rates have been entered; management allowances are not included."
      );
    }

    loadCloudRates().catch((error) => {
      if (cancelled) return;
      setManagementRates(emptyManagementRates());
      setManagementRatesSaved(false);
      setManagementRatesDirty(false);
      setManagementRatesUserId(userSession.userId);
      setManagementRatesStatus(
        error instanceof Error
          ? `Regional rates could not be loaded: ${error.message}`
          : "Regional rates could not be loaded."
      );
    });

    return () => {
      cancelled = true;
    };
  }, [userSession?.userId, userSession?.authProvider]);

  useEffect(() => {
    if (
      !supabase ||
      userSession?.authProvider !== "supabase" ||
      !["builder", "quantity-surveyor"].includes(userSession.role) ||
      managementRatesUserId !== userSession.userId ||
      !managementRatesDirty
    ) {
      return undefined;
    }

    const timeout = window.setTimeout(async () => {
      const rows = SA_REGIONS.map((region) => {
        const rate = managementRates[region.id] || {};
        return {
          region_id: region.id,
          site_manager_pct: rate.siteManagerPct ?? null,
          project_manager_pct: rate.projectManagerPct ?? null,
          source: rate.source || "",
          verified_on: rate.verifiedOn || null,
        };
      });
      const { error } = await supabase
        .from("regional_management_rates")
        .upsert(rows, { onConflict: "region_id" });
      if (error) {
        setManagementRatesSaved(false);
        setManagementRatesDirty(false);
        setManagementRatesStatus(`Regional rate changes could not be saved: ${error.message}`);
      } else {
        setManagementRatesSaved(true);
        setManagementRatesDirty(false);
        setManagementRatesStatus("Regional management rates saved to the secured database.");
      }
    }, 650);

    return () => window.clearTimeout(timeout);
  }, [
    managementRates,
    managementRatesDirty,
    managementRatesUserId,
    managementRatesSaved,
    userSession?.authProvider,
    userSession?.role,
    userSession?.userId,
  ]);

  const setters = {
    setPreliminaries,
    setEarthworks,
    setRebar,
    setFoundationWalls,
    setSurfaceBed,
    setOpenings,
    setStructural,
    setRoof,
    setPlumbing,
    setElectrical,
    setFinishes,
    setSecondFix,
    setExternalWorks,
    setRoom,
  };

  const projectState = {
    projectType,
    regionId,
    managementRates,
    room,
    storeys: floors,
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
  };

  const estimate = buildEstimate(projectState, prices);
  const managementRatesLoaded =
    !supabase ||
    userSession?.authProvider !== "supabase" ||
    managementRatesUserId === userSession.userId;
  function handleFootprintChange(field, value) {
    const nextRoom = {
      ...room,
      [field]: value,
      trueFloorAreaM2: null,
      trueFootprintAreaM2: null,
      trueExternalPerimeterM: null,
      upperFloorAreaM2: null,
      planShape: "rectangle",
    };
    setRoom(nextRoom);
    if (field === "length" || field === "width") {
      const perim = +(2 * ((nextRoom.length || 0) + (nextRoom.width || 0))).toFixed(1);
      setEarthworks((p) => ({ ...p, trenchLength: perim }));
    }
  }

  function handleQuickHousePreset(cfg) {
    setProjectType("newBuild");
    applyHousePreset(cfg, projectState, setters);
    const totalAreaM2 =
      cfg.sizeMode === "area"
        ? Number(cfg.floorAreaM2) || 0
        : (Number(cfg.length) || 0) * (Number(cfg.width) || 0);
    setRooms(
      generateStarterRooms({
        totalAreaM2,
        bedrooms: cfg.bedrooms,
        bathrooms: cfg.bathrooms,
      })
    );
    setFloors(cfg.storeys === "double" ? 2 : 1);
    setLastExtracted(null);
    setAppliedDefaults(Array.of());
  }

  function handleHomeownerGenerate(details) {
    handleQuickHousePreset({
      sizeMode: "area",
      floorAreaM2: details.floorAreaM2,
      bedrooms: details.bedrooms,
      bathrooms: details.bathrooms,
      kitchens: details.kitchens,
      cupboardBedrooms: details.cupboardBedrooms,
      storeys: details.storeys === 2 ? "double" : "single",
      garageType: "none",
    });
    setExternalWorks((current) => ({
      ...current,
      ...details.externalWorks,
    }));
    setRoom((current) => ({
      ...current,
      extras: {
        ...(current.extras || {}),
        ...details.homeExtras,
      },
    }));
    setEarthworks((prev) => ({ ...prev, slopePercent: 0 }));
    setRegionId(details.regionId);
    setPrices(applyRegionToPrices(DEFAULT_PRICES, details.regionId).prices);
  }

  function handleManagementRatesChange(nextRates) {
    setManagementRates(nextRates);
    if (!supabase || userSession?.authProvider !== "supabase") {
      setManagementRatesSaved(saveManagementRates(nextRates));
      setManagementRatesDirty(false);
      setManagementRatesStatus("Management rate changes are saved in this browser.");
      return;
    }
    setManagementRatesSaved(false);
    setManagementRatesDirty(true);
    setManagementRatesStatus("Saving regional management rates...");
  }

  function handleAddPlanItems(document) {
    const measuredItems = (document.analysis?.items || []).filter(
      (item) =>
        Number.isFinite(item.quantity) &&
        item.quantity > 0 &&
        item.description
    );
    const additions = measuredItems.map((item, index) => {
      const rate = rateForBoqItem(item.description, item.unit, null, prices);
      return {
        sheet: `AI ${document.planType} · ${document.file.name}${item.page ? ` · page ${item.page}` : ""}`,
        rowIndex: boqItems.length + index,
        rateCol: null,
        amtCol: null,
        section: /^\d{1,2}\.\d+/.test(item.reference || "")
          ? sectionFromCode(item.reference)
          : "Other",
        ref: item.reference || `AI-${boqItems.length + index + 1}`,
        description: item.description,
        unit: item.unit || "item",
        qty: item.quantity,
        rate,
        total: +(item.quantity * rate).toFixed(2),
        confidence: item.confidence,
        measurementBasis: item.measurementBasis,
        sourcePage: item.page,
      };
    });
    setBoqItems((current) => [...current, ...additions]);
    setPlanDocuments((current) =>
      current.map((plan) =>
        plan.id === document.id ? { ...plan, boqItemsAdded: true } : plan
      )
    );
  }

  async function handleSignOut() {
    if (supabase && userSession?.authProvider === "supabase") {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(`Could not sign out: ${error.message}`);
        return;
      }
    }
    window.location.reload();
  }

  function handleApplyExtracted(rawData) {
    const data = fillMissingPlanDefaults(rawData);
    const extractedStoreys = Number(data.floors ?? data.storeys);
    if (Number.isFinite(extractedStoreys) && extractedStoreys > 0) {
      setFloors(Math.max(1, Math.min(30, Math.round(extractedStoreys))));
    }
    applyFullPlanData(data, projectState, setters);
    setLastExtracted(data);
    setAppliedDefaults(data.suggestedDefaults || Array.of());

    setEarthworks((prev) => ({
      ...prev,
      trenchLength: data.foundationTrenchM,
    }));
    setSurfaceBed((prev) => ({
      ...prev,
      areaM2: data.floorAreaM2,
    }));
    setOpenings((prev) => ({
      ...prev,
      doorCount: data.doorCount,
      windowCount: data.windowCount,
    }));
    setPlumbing((prev) => ({
      ...prev,
      wetPoints: data.wetPoints,
    }));
    setElectrical((prev) => ({
      ...prev,
      lightPoints: data.lightPoints,
      plugPoints: data.plugPoints,
      switchPoints: data.switchPoints,
    }));
    setSecondFix((prev) => ({
      ...prev,
      cupboardLm: data.cupboardLm,
    }));

    if (Array.isArray(data.rooms) && data.rooms.length > 0) {
      setRooms(
        data.rooms.map((entry, idx) =>
          normalizeRoom({ ...entry, source: "pdf" }, idx)
        )
      );
    } else {
      setRooms(
        generateStarterRooms({
          totalAreaM2: data.floorAreaM2,
          bedrooms: Number(data.bedrooms) || 3,
          bathrooms: Number(data.bathrooms) || 2,
        })
      );
    }
  }

  const stages = buildTradeStages(projectState, setters, estimate, prices, handleFootprintChange);

  if (!authReady) {
    return (
      <main>
        <KanvisBrand />
        <p className="prototype-notice" role="status">Restoring your secure session...</p>
      </main>
    );
  }

  if (!userSession) {
    return (
      <main>
        <KanvisBrand />
        <EntryGate onEnter={setUserSession} authError={authError} />
      </main>
    );
  }

  if (!managementRatesLoaded) {
    return (
      <main>
        <KanvisBrand />
        <p className="prototype-notice" role="status">
          Loading regional management rates...
        </p>
      </main>
    );
  }

  if (userSession.role === "homeowner") {
    return (
      <main>
        <KanvisBrand />
        <div className="user-session-bar" aria-label="Current session">
          <span>
            Signed in as <strong>{userSession.username}</strong>
          </span>
          <span className="user-role">Homeowner</span>
          {userSession.requestedRole &&
            userSession.requestedRole !== "homeowner" &&
            userSession.role === "homeowner" && (
              <span>
                {userSession.requestedRole} access pending approval
              </span>
            )}
          <button type="button" className="entry-secondary" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
        {authError && (
          <p className="entry-error" role="alert">{authError}</p>
        )}
        {userSession.authProvider === "supabase" && managementRatesStatus && (
          <p className="estimate-disclaimer" role="status">
            {managementRatesStatus}
          </p>
        )}
        <HomeownerEstimator
          estimate={estimate}
          projectState={projectState}
          onGenerate={handleHomeownerGenerate}
        />
      </main>
    );
  }

  const roleLabels = {
    builder: "Builder",
    "quantity-surveyor": "Quantity Surveyor",
  };

  return (
    <main>
      <KanvisBrand />
      <div className="user-session-bar" aria-label="Current session">
        <span>
          Signed in as <strong>{userSession.username}</strong>
        </span>
        <span className="user-role">
          {roleLabels[userSession.role] || userSession.role}
        </span>
        {userSession.requestedRole &&
          userSession.requestedRole !== "homeowner" &&
          userSession.role === "homeowner" && (
            <span>{userSession.requestedRole} access pending approval</span>
          )}
        <button type="button" className="entry-secondary" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
      {authError && (
        <p className="entry-error" role="alert">{authError}</p>
      )}
      {userSession.authProvider === "supabase" && managementRatesStatus && (
        <p className="estimate-disclaimer" role="status">
          {managementRatesStatus}
        </p>
      )}
      <GuidedEstimator
        role={userSession.role}
        userSession={userSession}
        planFile={planFile}
        planDocuments={planDocuments}
        onChangePlanDocuments={setPlanDocuments}
        onAddPlanItems={handleAddPlanItems}
        boqItems={boqItems}
        rooms={rooms}
        floors={floors}
        prices={prices}
        estimate={estimate}
        stages={stages}
        projectState={projectState}
        projectType={projectType}
        regionId={regionId}
        onRegionChange={setRegionId}
        managementRates={managementRates}
        onChangeManagementRates={handleManagementRatesChange}
        managementRatesSaved={managementRatesSaved}
        managementRatesStatus={managementRatesStatus}
        managementRatesStorage={
          userSession.authProvider === "supabase" ? "database" : "browser"
        }
        onChangeProjectType={setProjectType}
        extracted={lastExtracted}
        appliedDefaults={appliedDefaults}
        onApplyPreset={handleQuickHousePreset}
        onApplySlope={(slopePercent) =>
          setEarthworks((prev) => ({ ...prev, slopePercent }))
        }
        onFileSelect={setPlanFile}
        onApplyExtracted={handleApplyExtracted}
        onItemsChange={setBoqItems}
        onChangePrices={setPrices}
        onChangeRooms={setRooms}
        onChangeFloors={setFloors}
      />
    </main>
  );
}
