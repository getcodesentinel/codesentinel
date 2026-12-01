import type { HotspotReportItem } from "@codesentinel/reporter";
import { countLabel } from "../../lib/text";
import { formatInteger, formatScore } from "../../lib/format";
import { LabelSm } from "./typography";

export const RankedListRow = ({
  hotspot,
  index,
}: {
  hotspot: HotspotReportItem;
  index: number;
}) => {
  const evidence =
    hotspot.commitCount === null && hotspot.churnTotal === null
      ? "No change history"
      : `${hotspot.commitCount === null ? "n/a commits" : countLabel(hotspot.commitCount, "commit")} · ${formatInteger(hotspot.churnTotal)} churn`;
  return (
    <div className="py-4">
      <div className="grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-3 md:grid-cols-[2.5rem_minmax(0,1fr)_auto_4rem]">
        <LabelSm>#{index + 1}</LabelSm>
        <span className="min-w-0 break-all font-medium text-on-surface" title={hotspot.target}>
          {hotspot.target}
        </span>
        <span className="col-start-2 text-[0.8125rem] text-on-surface-variant md:col-start-3">
          {evidence}
        </span>
        <span className="col-start-3 row-start-1 text-right font-medium text-on-surface md:col-start-4">
          {formatScore(hotspot.score)}
        </span>
      </div>
    </div>
  );
};
