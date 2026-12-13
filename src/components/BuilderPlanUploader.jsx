import { useState } from "react";
import { supabase, planAnalysisEnabled } from "../lib/supabaseClient";

const PLAN_TYPES = [
  ["architectural", "Architectural"],
  ["structural", "Structural / engineering"],
  ["plumbing", "Plumbing / drainage"],
  ["electrical", "Electrical"],
  ["roofing", "Roofing"],
  ["site-development", "Site development"],
  ["other", "Other"],
];

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
const planTypeLabel = (planType) =>
  PLAN_TYPES.find(([value]) => value === planType)?.[1] || "Other";

export default function BuilderPlanUploader({
  documents,
  onChangeDocuments,
  userSession,
  onAddPlanItems,
}) {
  const [planType, setPlanType] = useState(PLAN_TYPES[0][0]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [consent, setConsent] = useState(false);
  const canAnalyze =
    planAnalysisEnabled &&
    Boolean(supabase) &&
    userSession?.authProvider === "supabase" &&
    ["builder", "quantity-surveyor"].includes(userSession.role);

  function updateDocument(id, updates) {
    onChangeDocuments((currentDocuments) =>
      currentDocuments.map((document) =>
        document.id === id ? { ...document, ...updates } : document
      )
    );
  }

  function addFiles(event) {
    const selected = Array.from(event.target.files || []);
    const invalid = selected.find(
      (file) =>
        (!file.type.includes("pdf") && !file.name.toLowerCase().endsWith(".pdf")) ||
        file.size > MAX_FILE_SIZE_BYTES
    );
    if (invalid) {
      setError(
        invalid.size > MAX_FILE_SIZE_BYTES
          ? `${invalid.name} is larger than the 50 MB limit.`
          : `${invalid.name} is not a PDF file.`
      );
      event.target.value = "";
      return;
    }

    const additions = selected.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
      file,
      planType,
      analysis: null,
      analysisStatus: "",
    }));
    onChangeDocuments([...documents, ...additions]);
    setError("");
    event.target.value = "";
  }

  async function analyzeDocument(document) {
    if (!consent) {
      setError("Confirm the plan-analysis consent before uploading a drawing.");
      return;
    }
    if (!canAnalyze) {
      setError("Secure plan analysis is not enabled for this account or deployment.");
      return;
    }

    setBusyId(document.id);
    setError("");
    updateDocument(document.id, { analysisStatus: "Uploading securely..." });
    let storagePath = "";
    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      const session = sessionData?.session;
      if (sessionError || !session || session.user.id !== userSession.userId) {
        throw new Error("Your session could not be verified. Sign in again.");
      }

      storagePath = `${session.user.id}/${globalThis.crypto.randomUUID()}.pdf`;
      const { error: uploadError } = await supabase.storage
        .from("plan-files")
        .upload(storagePath, document.file, {
          contentType: "application/pdf",
          upsert: false,
        });
      if (uploadError) throw new Error(`Plan upload failed: ${uploadError.message}`);

      updateDocument(document.id, { analysisStatus: "Analyzing drawing..." });
      const response = await fetch("/api/read-plan", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          consent: true,
          discipline: document.planType,
          storagePath,
        }),
      });

      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error("The plan-analysis endpoint returned an unreadable response.");
      }
      if (!response.ok) {
        throw new Error(result?.error || "Plan analysis failed.");
      }

      updateDocument(document.id, {
        analysis: result,
        analysisStatus: "Analysis ready for professional review.",
      });
    } catch (requestError) {
      if (storagePath) {
        const { error: cleanupError } = await supabase.storage
          .from("plan-files")
          .remove([storagePath]);
        if (cleanupError) {
          setError(
            `${requestError instanceof Error ? requestError.message : "Plan analysis failed."} Temporary upload cleanup also failed; contact support.`
          );
          updateDocument(document.id, { analysisStatus: "Analysis failed." });
          setBusyId("");
          return;
        }
      }
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Plan analysis failed. Please try again.";
      setError(message);
      updateDocument(document.id, { analysisStatus: "Analysis failed." });
    } finally {
      setBusyId("");
    }
  }

  return (
    <section>
      <h2>Construction Plan Upload</h2>
      <p className="estimate-disclaimer">
        Plan analysis produces draft take-off suggestions, not certified
        quantities or compliance advice. Review every item against the complete,
        current drawing set and have the relevant registered professionals
        verify it before pricing or construction.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "end" }}>
        <label>
          Drawing discipline
          <select
            value={planType}
            onChange={(event) => setPlanType(event.target.value)}
          >
            {PLAN_TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Add PDF drawings (up to 50 MB each)
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            aria-label="Add building plan PDFs"
            onChange={addFiles}
          />
        </label>
      </div>

      {canAnalyze ? (
        <label className="prototype-notice" style={{ display: "block", marginTop: 12 }}>
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />{" "}
          I consent to uploading these plans to private QSi storage and sending
          them to Google Gemini for analysis. QSi requests deletion of temporary
          files after processing; Google retention is subject to its service
          terms. Extracted results remain in this browser session.
        </label>
      ) : (
        <p className="prototype-notice">
          Secure analysis is disabled until Supabase, the Vercel endpoint, and
          the plan-analysis feature flag are configured. PDFs stay in this
          browser session and are not uploaded while analysis is disabled.
        </p>
      )}

      {error && (
        <p role="alert" className="entry-error">
          {error}
        </p>
      )}

      {documents.length > 0 ? (
        <div style={{ overflowX: "auto", marginTop: 14 }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: "left", padding: 8 }}>File</th>
                <th scope="col" style={{ textAlign: "left", padding: 8 }}>Discipline</th>
                <th scope="col" style={{ textAlign: "right", padding: 8 }}>Size</th>
                <th scope="col" style={{ padding: 8 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((document) => {
                return (
                  <tr key={document.id}>
                    <td style={{ padding: 8 }}>{document.file.name}</td>
                    <td style={{ padding: 8 }}>
                      <select
                        aria-label={`Discipline for ${document.file.name}`}
                        value={document.planType}
                        onChange={(event) =>
                          updateDocument(document.id, {
                            planType: event.target.value,
                          })
                        }
                      >
                        {PLAN_TYPES.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: 8, textAlign: "right" }}>
                      {(document.file.size / (1024 * 1024)).toFixed(1)} MB
                    </td>
                    <td style={{ padding: 8, textAlign: "center" }}>
                      <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 8 }}>
                        {canAnalyze && !document.analysis && (
                          <button
                            type="button"
                            disabled={Boolean(busyId)}
                            onClick={() => analyzeDocument(document)}
                          >
                            {busyId === document.id ? "Analyzing..." : "Analyze PDF"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="entry-secondary"
                          disabled={busyId === document.id}
                          onClick={() =>
                            onChangeDocuments(
                              documents.filter((item) => item.id !== document.id)
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                      {document.analysisStatus && (
                        <p role="status" style={{ margin: "8px 0 0" }}>
                          {document.analysisStatus}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {documents
            .filter((document) => document.analysis)
            .map((document) => {
              const analysis = document.analysis;
              const measuredCount = analysis.items.filter(
                (item) =>
                  Number.isFinite(item.quantity) &&
                  item.quantity > 0 &&
                  item.description
              ).length;
              return (
                <section key={`${document.id}-analysis`} style={{ marginTop: 18 }}>
                  <h3>
                    Draft take-off · {document.file.name} ·{" "}
                    {planTypeLabel(document.planType)}
                  </h3>
                  <p className="estimate-disclaimer">
                    Quantities are AI-extracted and unverified. Confidence is a
                    prioritization aid only, not a measure of accuracy.
                  </p>
                  {analysis.items.length > 0 && (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr>
                            <th scope="col" style={{ textAlign: "left", padding: 8 }}>Ref / page</th>
                            <th scope="col" style={{ textAlign: "left", padding: 8 }}>Description / basis</th>
                            <th scope="col" style={{ textAlign: "right", padding: 8 }}>Quantity</th>
                            <th scope="col" style={{ textAlign: "left", padding: 8 }}>Unit</th>
                            <th scope="col" style={{ textAlign: "left", padding: 8 }}>Confidence</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analysis.items.map((item, index) => (
                            <tr key={`${item.reference}-${item.page}-${index}`}>
                              <td style={{ padding: 8 }}>
                                {item.reference || "—"}
                                {item.page ? ` · p. ${item.page}` : ""}
                              </td>
                              <td style={{ padding: 8 }}>
                                <strong>{item.description}</strong>
                                {item.measurementBasis && (
                                  <div style={{ color: "var(--text-muted)" }}>
                                    {item.measurementBasis}
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: 8, textAlign: "right" }}>
                                {item.quantity ?? "Not measured"}
                              </td>
                              <td style={{ padding: 8 }}>{item.unit || "—"}</td>
                              <td style={{ padding: 8 }}>{item.confidence}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {analysis.missingSpecifications?.length > 0 && (
                    <div>
                      <h4>Missing or unclear specifications</h4>
                      <ul>
                        {analysis.missingSpecifications.map((item, index) => (
                          <li key={`${document.id}-missing-${index}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.warnings?.length > 0 && (
                    <div>
                      <h4>Review warnings</h4>
                      <ul>
                        {analysis.warnings.map((item, index) => (
                          <li key={`${document.id}-warning-${index}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={measuredCount === 0 || document.boqItemsAdded}
                    onClick={() => onAddPlanItems(document)}
                  >
                    {document.boqItemsAdded
                      ? "Items added to editable BOQ"
                      : `Add ${measuredCount} measured item${measuredCount === 1 ? "" : "s"} to editable BOQ`}
                  </button>
                </section>
              );
            })}
        </div>
      ) : (
        <p style={{ color: "var(--text-muted)" }}>No plan PDFs added yet.</p>
      )}
    </section>
  );
}
