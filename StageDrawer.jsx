import { useState } from "react";
import { formatZar } from "../data/prices";

const ICON_PATHS = {
  site: (
    <>
      <path d="M3 19L19 3v16H3z" />
      <path d="M9 19v-3M14 19v-3" />
    </>
  ),
  demolition: (
    <>
      <path d="M14 4l6 6-3 3-6-6 3-3z" />
      <path d="M12.5 8.5L4 17l3 3 8.5-8.5" />
    </>
  ),
  concrete: (
    <>
      <path d="M3 16h18v4H3z" />
      <path d="M6 12h12v4H6z" />
      <path d="M8 8h8M12 4v8" />
    </>
  ),
  brickwork: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1" />
      <path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4" />
    </>
  ),
  roofing: (
    <>
      <path d="M2.5 12L12 4l9.5 8" />
      <path d="M5 10.5V20h14v-9.5" />
    </>
  ),
  plumbing: (
    <>
      <path d="M12 3.5c3.5 4.2 5.5 7 5.5 9.8a5.5 5.5 0 0 1-11 0c0-2.8 2-5.6 5.5-9.8z" />
      <path d="M9.5 14a2.8 2.8 0 0 0 2.5 2" />
    </>
  ),
  electrical: (
    <path d="M13 2.5L5.5 13h6l-1 8.5L18.5 11h-6l.5-8.5z" />
  ),
  finishes: (
    <>
      <rect x="4" y="4" width="13" height="5" rx="1" />
      <path d="M17 6.5h2.5v4.5H11v3" />
      <rect x="9.5" y="14" width="3" height="6" rx="1" />
    </>
  ),
  externals: (
    <>
      <path d="M12 20V10" />
      <path d="M12 12c-4.5 0-7-3-7-7 4.5 0 7 2.5 7 7z" />
      <path d="M12 15c4.5 0 7-2.5 7-6.5-4.5 0-7 2-7 6.5z" />
    </>
  ),
  extras: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
    </>
  ),
};

function StageIcon({ id }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[id] || <rect x="4" y="4" width="16" height="16" rx="2" />}
    </svg>
  );
}

export default function StageDrawer({ stages }) {
  const [openId, setOpenId] = useState(() => stages[0]?.id ?? null);
  const activeStage = stages.find((s) => s.id === openId) || null;

  return (
    <div id="trade-estimate">
      <div className="stage-tiles">
        {stages.map((stage) => {
          const isOpen = stage.id === openId;
          return (
            <button
              key={stage.id}
              type="button"
              aria-expanded={isOpen}
              className={`stage-tile${isOpen ? " active" : ""}`}
              onClick={() => setOpenId(isOpen ? null : stage.id)}
            >
              <span className="stage-tile-icon">
                <StageIcon id={stage.id} />
              </span>
              <span className="stage-tile-title">{stage.label}</span>
              <span className="stage-tile-amount">{formatZar(stage.amount)}</span>
            </button>
          );
        })}
      </div>

      {activeStage && <div className="stage-panel">{activeStage.content}</div>}
    </div>
  );
}
