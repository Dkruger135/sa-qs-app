import { formatZar } from "../data/prices";
import { SA_REGIONS } from "../data/regions";
import PercentInput from "./PercentInput";

export default function BuilderCommercials({
  managementRates,
  onChangeManagementRates,
  managementRatesSaved,
  managementRatesStorage = "browser",
  managementRatesStatus = "",
  profitPct,
  onChangeProfitPct,
  prelimPct,
  onChangePrelimPct,
  estimate,
}) {
  function updateRegion(regionId, field, value) {
    const current = managementRates[regionId] || {};
    onChangeManagementRates({
      ...managementRates,
      [regionId]: { ...current, [field]: value },
    });
  }

  const costBase = estimate?.total ?? 0;
  const profitAmount = costBase * (profitPct / 100);
  const afterProfit = costBase + profitAmount;
  const preliminariesAmount = afterProfit * (prelimPct / 100);

  return (
    <section>
      <h2>Management Rates &amp; Quote Assumptions</h2>
      <p className="estimate-disclaimer">
        These regional allowances are shared with homeowner estimates. Enter
        and verify them from a current local source; they are not statutory
        South African tariffs or published live salary rates. Manager
        percentages are applied to the estimated build cost before contingency.
        {managementRatesStorage === "database"
          ? " Changes are saved to the secured shared database."
          : " Values are saved only in this browser."}
      </p>

      <h3>Manager allowances by region</h3>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
          <thead>
            <tr>
              <th scope="col" style={{ textAlign: "left", padding: 8 }}>Region</th>
              <th scope="col" style={{ textAlign: "left", padding: 8 }}>Site manager (% of build)</th>
              <th scope="col" style={{ textAlign: "left", padding: 8 }}>Project manager (% of build)</th>
              <th scope="col" style={{ textAlign: "left", padding: 8 }}>Source / verified date</th>
            </tr>
          </thead>
          <tbody>
            {SA_REGIONS.map((region) => {
              const rates = managementRates[region.id] || {};
              return (
                <tr key={region.id}>
                  <td style={{ padding: 8 }}>{region.label}</td>
                  <td style={{ padding: 8 }}>
                    <PercentInput
                      min={0}
                      max={100}
                      aria-label={`${region.label} site manager percentage`}
                      value={rates.siteManagerPct ?? ""}
                      onChange={(value) =>
                        updateRegion(region.id, "siteManagerPct", value)
                      }
                    />
                  </td>
                  <td style={{ padding: 8 }}>
                    <PercentInput
                      min={0}
                      max={100}
                      aria-label={`${region.label} project manager percentage`}
                      value={rates.projectManagerPct ?? ""}
                      onChange={(value) =>
                        updateRegion(region.id, "projectManagerPct", value)
                      }
                    />
                  </td>
                  <td style={{ padding: 8 }}>
                    <input
                      type="text"
                      aria-label={`${region.label} management rate source`}
                      placeholder="Source or quote reference"
                      value={rates.source || ""}
                      onChange={(event) =>
                        updateRegion(region.id, "source", event.target.value)
                      }
                    />
                    <input
                      type="date"
                      aria-label={`${region.label} rate verified date`}
                      value={rates.verifiedOn || ""}
                      onChange={(event) =>
                        updateRegion(region.id, "verifiedOn", event.target.value)
                      }
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p role="status" aria-live="polite">
        {managementRatesStatus ||
          (managementRatesSaved
          ? managementRatesStorage === "database"
            ? "Management rate changes are saved in the secured database."
            : "Management rate changes are saved in this browser."
          : managementRatesStorage === "database"
            ? "Management rate changes could not be saved to the database. Keep a separate copy before leaving."
            : "Could not save management rates in this browser. Keep a separate copy before leaving.")}
      </p>

      <h3>Standard quote allowances</h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        <label>
          Profit markup on cost (%)
          <PercentInput
            min={0}
            max={60}
            emptyValue={0}
            aria-label="Profit markup on cost (%)"
            value={profitPct}
            onChange={onChangeProfitPct}
          />
        </label>
        <label>
          Preliminaries &amp; general (%)
          <PercentInput
            min={0}
            max={35}
            emptyValue={0}
            aria-label="Preliminaries and general (%)"
            value={prelimPct}
            onChange={onChangePrelimPct}
          />
        </label>
      </div>
      <p>
        Current quote basis: build estimate {formatZar(costBase)}; profit markup{" "}
        {formatZar(profitAmount)}; P&amp;Gs {formatZar(preliminariesAmount)}.
        Default markup and P&amp;Gs are editable estimates, not prescribed legal
        rates.
      </p>
    </section>
  );
}
