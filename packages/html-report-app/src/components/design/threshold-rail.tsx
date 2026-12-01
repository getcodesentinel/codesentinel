import { getBandIndex } from "../../app/report-data";
import { cn } from "../../lib/utils";

type ThresholdRailProps = {
  bands: readonly { label: string; from: number }[];
  value: number;
  valueLabel: string;
  bandLabel: string;
  direction: "risk" | "health";
  className?: string;
};

export const ThresholdRail = ({
  bands,
  value,
  valueLabel,
  bandLabel,
  direction,
  className,
}: ThresholdRailProps) => {
  const active = getBandIndex(bands, value);
  const tone =
    direction === "risk"
      ? active >= 3
        ? "bg-error"
        : active >= 1
          ? "bg-primary/60"
          : "bg-primary/35"
      : active === 3
        ? "bg-tertiary"
        : active === 2
          ? "bg-tertiary/70"
          : active === 1
            ? "bg-primary/40"
            : "bg-error/70";
  return (
    <div
      className={cn("space-y-2", className)}
      role="img"
      title={`${valueLabel} of 100, ${bandLabel.toLowerCase()}`}
      aria-label={`${valueLabel} of 100, ${bandLabel.toLowerCase()}`}
    >
      <div className="flex h-3 gap-1">
        {bands.map((band, index) => (
          <span
            key={band.label}
            className={cn(
              "min-w-0 flex-1 rounded-[2px]",
              index === active ? tone : "bg-surface-container-high",
            )}
          />
        ))}
      </div>
      <div className="flex gap-1">
        {bands.map((band, index) => (
          <span
            key={band.label}
            className={cn(
              "min-w-0 flex-1 text-[0.6875rem]",
              index === active ? "font-medium text-on-surface" : "text-on-surface-variant",
              index === 0
                ? "text-left"
                : index === bands.length - 1
                  ? "text-right"
                  : "hidden text-center sm:block",
            )}
          >
            {band.label}
          </span>
        ))}
      </div>
    </div>
  );
};
