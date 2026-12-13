import { useState } from "react";
import { formatZar } from "../data/prices";
import { downloadEstimatePdf } from "../qs/exportPdf";
import QuickHouseForm from "./QuickHouseForm";
import PdfUpload from "./PdfUpload";
import BuilderPlanUploader from "./BuilderPlanUploader";
import BuilderCommercials from "./BuilderCommercials";
import BoqUploader from "./BoqUploader";
import PriceEditor from "./PriceEditor";
import RateBookSection from "./RateBookSection";
import RoomScheduleCard from "./RoomScheduleCard";
import EmptyLotCostingCard from "./EmptyLotCostingCard";
import EstimateSummary from "./EstimateSummary";
import ComplianceAndCashflow from "./ComplianceAndCashflow";
import ConstructionProgramme from "./ConstructionProgramme";
import BendingSchedule from "./BendingSchedule";

export default function GuidedEstimator({
  role,
  planFile,
  planDocuments,
  onChangePlanDocuments,
  userSession,
  onAddPlanItems,
  boqItems,
  rooms,
  floors,
  prices,
  estimate,
  stages,
  projectState,
  projectType,
  onChangeProjectType,
  regionId,
  onRegionChange,
  managementRates,
  onChangeManagementRates,
  managementRatesSaved,
  managementRatesStorage,
  managementRatesStatus,
  onApplyPreset,
  onApplySlope,
  onFileSelect,
  onApplyExtracted,
  onItemsChange,
  onChangePrices,
  onChangeRooms,
  onChangeFloors,
  extracted,
  appliedDefaults,
}) {
  const [step, setStep] = useState(0);
  const [profitPct, setProfitPct] = useState(15);
  const [prelimPct, setPrelimPct] = useState(8);
  const [includeVat, setIncludeVat] = useState(true);
  const [downloadStatus, setDownloadStatus] = useState("");

  const setupSteps = [
    { id: "house", label: "House details", kind: "house" },
    role === "builder" || role === "quantity-surveyor"
      ? { id: "plans", label: "Building plans", kind: "plans" }
      : { id: "pdf", label: "Floor plan", kind: "pdf" },
    { id: "boq", label: "BOQ / tender", kind: "boq" },
    { id: "rates", label: "Regional rates", kind: "rates" },
    ...(role === "builder" || role === "quantity-surveyor"
      ? [{ id: "commercials", label: "Management & quote assumptions", kind: "commercials" }]
      : []),
  ];
  const roomSteps = [{ id: "rooms", label: "Room schedule", kind: "rooms" }];
  const tradeSteps = stages.map((stage) => ({
    id: stage.id,
    label: stage.label,
    kind: "trade",
    stage,
  }));
  const reviewSteps = [
    { id: "summary", label: "Estimate summary", kind: "summary" },
    { id: "compliance", label: "Compliance & cash flow", kind: "compliance" },
    { id: "programme", label: "Construction programme", kind: "programme" },
  ];
  const steps = [
    ...setupSteps,
    ...roomSteps,
    ...tradeSteps,
    ...reviewSteps,
  ];
  const active = steps[step];
  const stepNumber = step + 1;

  function goTo(nextStep) {
    setStep(Math.max(0, Math.min(steps.length - 1, nextStep)));
    window.requestAnimationFrame(() =>
      document.querySelector(".guided-content")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    );
  }

  function renderActiveStep() {
    if (active.kind === "house") {
      return (
        <QuickHouseForm
          onApplyPreset={onApplyPreset}
          onApplySlope={onApplySlope}
        />
      );
    }
    if (active.kind === "pdf") {
      return (
        <PdfUpload
          planFile={planFile}
          onFileSelect={onFileSelect}
        />
      );
    }
    if (active.kind === "plans") {
      return (
        <BuilderPlanUploader
          documents={planDocuments}
          onChangeDocuments={onChangePlanDocuments}
          userSession={userSession}
          onAddPlanItems={onAddPlanItems}
        />
      );
    }
    if (active.kind === "boq") {
      return (
        <BoqUploader
          prices={prices}
          boqItems={boqItems}
          onItemsChange={onItemsChange}
          onApplyExtracted={onApplyExtracted}
          allowManualItems={role === "builder" || role === "quantity-surveyor"}
          prelimPct={prelimPct}
          profitPct={profitPct}
          includeVat={includeVat}
          onChangePrelimPct={setPrelimPct}
          onChangeProfitPct={setProfitPct}
          onChangeIncludeVat={setIncludeVat}
        />
      );
    }
    if (active.kind === "rates") {
      return (
        <>
          <PriceEditor
            prices={prices}
            onChange={onChangePrices}
            regionId={regionId}
            onRegionChange={onRegionChange}
          />
          <RateBookSection prices={prices} onChange={onChangePrices} />
        </>
      );
    }
    if (active.kind === "commercials") {
      return (
        <BuilderCommercials
          managementRates={managementRates}
          onChangeManagementRates={onChangeManagementRates}
          managementRatesSaved={managementRatesSaved}
          managementRatesStorage={managementRatesStorage}
          managementRatesStatus={managementRatesStatus}
          profitPct={profitPct}
          onChangeProfitPct={setProfitPct}
          prelimPct={prelimPct}
          onChangePrelimPct={setPrelimPct}
          estimate={estimate}
        />
      );
    }
    if (active.kind === "rooms") {
      return (
        <>
          <RoomScheduleCard
            rooms={rooms}
            onChangeRooms={onChangeRooms}
            prices={prices}
          />
          <EmptyLotCostingCard
            rooms={rooms}
            extracted={extracted}
            floors={floors}
            onChangeFloors={onChangeFloors}
            prices={prices}
          />
        </>
      );
    }
    if (active.kind === "trade") {
      return <div className="stage-panel">{active.stage.content}</div>;
    }
    if (active.kind === "summary") {
      return (
        <div className="guided-summary">
          <EstimateSummary
            estimate={estimate}
            projectState={projectState}
            builderCommercials={
              role === "builder"
                ? { profitPct, prelimPct, includeVat }
                : null
            }
            includeVat={role === "builder" ? includeVat : undefined}
            onChangeIncludeVat={
              role === "builder" ? setIncludeVat : undefined
            }
          />
          <BendingSchedule rebar={estimate.rebar} />
          {role === "builder" && (
            <div className="homeowner-export">
              <button
                type="button"
                onClick={async () => {
                  setDownloadStatus("Preparing builder estimate PDF...");
                  try {
                    await downloadEstimatePdf("");
                    setDownloadStatus("Builder estimate PDF downloaded.");
                  } catch (error) {
                    setDownloadStatus(
                      error instanceof Error
                        ? error.message
                        : "Could not create the builder estimate PDF."
                    );
                  }
                }}
              >
                Download builder estimate PDF
              </button>
              {downloadStatus && (
                <p role="status" aria-live="polite">{downloadStatus}</p>
              )}
            </div>
          )}
        </div>
      );
    }
    if (active.kind === "compliance") {
      return (
        <ComplianceAndCashflow
          estimate={estimate}
          projectState={projectState}
        />
      );
    }
    if (active.kind === "programme") {
      return (
        <ConstructionProgramme
          estimate={estimate}
          planFile={planFile}
          boqItems={boqItems}
        />
      );
    }
    return null;
  }

  const completedCount = step;
  const progress = ((completedCount + 1) / steps.length) * 100;

  return (
    <div className="guided-shell">
      <aside className="guided-sidebar" aria-label="Estimator sections">
        <div className="guided-progress">
          <span>Estimate progress</span>
          <strong>{Math.round(progress)}%</strong>
        </div>
        <div className="guided-progress-track" aria-hidden="true">
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="guided-progress-list">
          {steps.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={[
                "guided-step",
                index === step ? "active" : "",
                index < step ? "complete" : "",
              ].join(" ").trim()}
              onClick={() => goTo(index)}
            >
              <span className="guided-step-number">
                {index < step ? "✓" : index + 1}
              </span>
              <span>{item.label}</span>
              {item.kind === "trade" && (
                <strong>{formatZar(item.stage.amount)}</strong>
              )}
            </button>
          ))}
        </div>
      </aside>

      <div className="guided-main">
        <div className="guided-header">
          <div>
            <span>
              Step {stepNumber} of {steps.length}
            </span>
            <h1>{active.label}</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <label>
              Project type{" "}
              <select
                aria-label="Project type"
                value={projectType}
                onChange={(event) => onChangeProjectType(event.target.value)}
              >
                <option value="newBuild">New build</option>
                <option value="renovation">Renovation / alteration</option>
              </select>
            </label>
            {active.kind === "trade" && (
              <strong className="guided-current-total">
                {formatZar(active.stage.amount)}
              </strong>
            )}
          </div>
        </div>

        {appliedDefaults.length > 0 && step === 0 && (
          <section className="defaults-banner" role="status" aria-live="polite">
            <strong>SA defaults used:</strong> {appliedDefaults.join(" • ")}
          </section>
        )}

        <div className="guided-content">{renderActiveStep()}</div>

        <div className="guided-navigation">
          <button
            type="button"
            className="guided-back"
            disabled={step === 0}
            onClick={() => goTo(step - 1)}
          >
            Back
          </button>
          <span>{active.label}</span>
          <button
            type="button"
            onClick={() =>
              step === steps.length - 1 ? goTo(0) : goTo(step + 1)
            }
          >
            {step === steps.length - 1 ? "Start a new pass" : "Save & continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
