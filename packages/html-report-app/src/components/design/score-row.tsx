import { getDimensionState } from "../../app/report-data";
import { formatScore } from "../../lib/format";

export const DimensionRow = ({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) => {
  const state = getDimensionState(value);
  const tone =
    state.level === "Critical"
      ? "bg-error/70"
      : state.level === "Moderate"
        ? "bg-primary/70"
        : "bg-primary/45";
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-3 text-sm">
        <span className="font-medium text-on-surface">{label}</span>
        <span className="text-on-surface">{formatScore(state.value)}</span>
        <span className={`min-w-24 text-right text-xs ${state.toneClassName}`}>{state.label}</span>
      </div>
      <div className="h-1.5 w-full bg-surface-container-high" aria-hidden="true">
        <div
          className={`h-full ${tone} ${state.value !== null && state.value > 0 ? "min-w-[2px]" : ""}`}
          style={{ width: `${Math.max(0, Math.min(100, state.value ?? 0))}%` }}
        />
      </div>
    </div>
  );
};
