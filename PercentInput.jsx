import { useState } from "react";

export default function PercentInput({
  value,
  onChange,
  min = 0,
  max = 100,
  emptyValue = null,
  style,
  "aria-label": ariaLabel,
}) {
  const [draft, setDraft] = useState(value == null ? "" : String(value));
  const numericDraft = Number(draft.replace(",", "."));

  function commit() {
    const normalized = draft.trim().replace(",", ".");
    if (!normalized) {
      setDraft(emptyValue == null ? "" : String(emptyValue));
      onChange(emptyValue);
      return;
    }

    const parsed = Number(normalized);
    const next = Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, parsed))
      : emptyValue;
    setDraft(next == null ? "" : String(next));
    onChange(next);
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      role="spinbutton"
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number.isFinite(numericDraft) ? numericDraft : undefined}
      value={draft}
      style={style}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
    />
  );
}
