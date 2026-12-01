import { useState } from "react";
import type {
  CodeSentinelReport,
  FileOwnershipReportItem,
  HotspotReportItem,
  RecentActivityReportItem,
} from "@codesentinel/reporter";
import { HoverTooltipPortal, useHoverTooltip } from "../components/design/hover-tooltip";
import { PageIntro } from "../components/design/page-intro";
import {
  ReportTable,
  ReportTableCell,
  ReportTableFrame,
  ReportTableHeaderCell,
  ReportTableRow,
} from "../components/design/report-table";
import { SurfacePanel } from "../components/design/surfaces";
import { BodySm, SectionHeading, TitleMd } from "../components/design/typography";
import { countLabel, fileTitleParts } from "../lib/text";
import { formatInteger, formatPercent, formatPercentValue, formatShortDate } from "../lib/format";
import { ChangeOwnershipAuditBlock } from "./change-ownership-audit-block";

type MetricMode = "commits" | "churn";
const hotspotSignal = (item: HotspotReportItem): string => {
  const { recentVolatility, topAuthorShareByCommits } = item;
  if (recentVolatility === null && topAuthorShareByCommits === null) return "n/a";
  if (item.commitCount === 0) return "Low change";
  if ((recentVolatility ?? 0) >= 0.7 || (topAuthorShareByCommits ?? 0) >= 0.85)
    return "High change";
  if ((recentVolatility ?? 0) >= 0.45 || (topAuthorShareByCommits ?? 0) >= 0.65) return "Changing";
  return "Low change";
};
const activityDate = (point: RecentActivityReportItem): string =>
  formatShortDate(`${point.bucketStartUtcDate}T00:00:00Z`);

const FileTitle = ({ path }: { path: string }) => {
  const { name, directory } = fileTitleParts(path);
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-medium" title={name}>
        {name}
      </p>
      <p className="truncate text-xs text-on-surface-variant" title={directory}>
        {directory}
      </p>
    </div>
  );
};
const insight = (report: CodeSentinelReport): string => {
  if (!report.changeOwnership.available)
    return "Ownership concentration details are unavailable for this snapshot.";
  const item = [...report.changeOwnership.moduleKnowledge].sort(
    (a, b) =>
      b.topAuthorShareByCommits - a.topAuthorShareByCommits || a.module.localeCompare(b.module),
  )[0];
  return item === undefined
    ? "Ownership concentration details are unavailable for this snapshot."
    : `${formatPercent(item.topAuthorShareByCommits)} of commits in ${item.module} come from one contributor.`;
};

const ActivityBar = ({ point }: { point: RecentActivityReportItem }) => {
  const { triggerProps, visible, x, y, offset } = useHoverTooltip();
  const tone =
    point.volatilityScore >= 0.85
      ? "bg-error/70"
      : point.volatilityScore >= 0.56
        ? "bg-tertiary/60"
        : "bg-tertiary/25";
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center text-[0.625rem]">
      <div
        {...triggerProps}
        className="flex h-40 w-full items-end border-b border-outline-variant/30"
      >
        <div
          className={`w-full ${tone}`}
          style={{ height: `${Math.max(0, Math.min(100, point.volatilityScore * 100))}%` }}
        />
      </div>
      <HoverTooltipPortal
        content={
          <div>
            {countLabel(point.commitCount, "commit")} · {countLabel(point.fileTouchCount, "file")}·{" "}
            {formatInteger(point.churnTotal)} churn
          </div>
        }
        offset={offset}
        visible={visible}
        x={x}
        y={y}
      />
    </div>
  );
};

const ShareRow = ({
  label,
  value,
  tone = "bg-primary/45",
}: {
  label: string;
  value: number | null | undefined;
  tone?: string;
}) => (
  <div className="space-y-2">
    <div className="flex justify-between gap-3 text-sm">
      <span>{label}</span>
      <span>{formatPercentValue(value)}</span>
    </div>
    <div className="h-1.5 bg-surface-container-high">
      <div
        className={`h-full ${tone} ${(value ?? 0) > 0 ? "min-w-[2px]" : ""}`}
        style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
      />
    </div>
  </div>
);

const OwnershipGroup = ({
  label,
  files,
  total,
  mode,
}: {
  label: FileOwnershipReportItem["ownershipLabel"];
  files: readonly FileOwnershipReportItem[];
  total: number;
  mode: MetricMode;
}) => {
  const [expanded, setExpanded] = useState(false);
  const name =
    label === "singleMaintainer"
      ? "Single maintainer"
      : label === "concentrated"
        ? "Concentrated"
        : "Shared";
  const tone =
    label === "singleMaintainer"
      ? "bg-error/70"
      : label === "concentrated"
        ? "bg-primary/70"
        : "bg-primary/45";
  return (
    <SurfacePanel className="min-w-0 space-y-4 p-5">
      <div>
        <TitleMd as="h3">{name}</TitleMd>
        <BodySm>
          {formatInteger(files.length)} of {countLabel(total, "file")}
        </BodySm>
      </div>
      <div className="h-1.5 bg-surface-container-high">
        <div
          className={`h-full ${tone} ${files.length > 0 && total > 0 ? "min-w-[2px]" : ""}`}
          style={{ width: `${total === 0 ? 0 : (files.length / total) * 100}%` }}
        />
      </div>
      <div className="space-y-4">
        {(expanded ? files : files.slice(0, 5)).map((file) => {
          const authors =
            mode === "commits" ? file.authorDistributionByCommits : file.authorDistributionByChurn;
          return (
            <div key={file.filePath} className="min-w-0 space-y-2 py-2">
              <FileTitle path={file.filePath} />
              {authors.slice(0, expanded ? undefined : 1).map((author) => (
                <div key={author.authorId} className="space-y-1">
                  <div className="flex justify-between gap-2 text-xs">
                    <span
                      className="min-w-0 truncate text-on-surface-variant"
                      title={author.authorId}
                    >
                      {author.authorId}
                    </span>
                    <span>{formatPercent(author.share)}</span>
                  </div>
                  <div className="h-1.5 bg-surface-container-high">
                    <div
                      className={`h-full ${tone} ${author.share > 0 ? "min-w-[2px]" : ""}`}
                      style={{ width: `${author.share * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {(files.length > 5 ||
        files.some(
          (file) =>
            (mode === "commits" ? file.authorDistributionByCommits : file.authorDistributionByChurn)
              .length > 1,
        )) && (
        <button
          className="text-sm font-medium text-tertiary hover:underline"
          type="button"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : `Show all ${formatInteger(files.length)}`}
        </button>
      )}
    </SurfacePanel>
  );
};

export const ChangeOwnershipScreen = ({ report }: { report: CodeSentinelReport }) => {
  const [mode, setMode] = useState<MetricMode>("commits");
  const data = report.changeOwnership;
  const summary = data.available ? data.metrics : null;
  const files = data.available ? (data.fileOwnership ?? []) : [];
  const posture = data.available ? data.posture : null;
  const contributors = data.available ? data.contributorOwnership : [];
  const activity = data.available ? data.recentActivity : [];
  const peak = activity.reduce<RecentActivityReportItem | undefined>(
    (best, point) =>
      best === undefined || point.volatilityScore > best.volatilityScore ? point : best,
    undefined,
  );
  const axisLabels = [activity[0], activity[Math.floor(activity.length / 2)], activity.at(-1)];
  const pairs = data.available ? data.coChangePairs : [];
  const modules = data.available
    ? [...data.moduleKnowledge]
        .sort(
          (a, b) =>
            b.topAuthorShareByCommits - a.topAuthorShareByCommits ||
            a.module.localeCompare(b.module),
        )
        .slice(0, 10)
    : [];
  const churn = [...report.hotspots]
    .sort(
      (a, b) => (b.commitCount ?? -1) - (a.commitCount ?? -1) || a.target.localeCompare(b.target),
    )
    .slice(0, 5);
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Change & ownership"
        title={report.repository.name}
        description="Who changes what, where ownership is concentrated, and where change pressure is not covered."
        meta={
          <span>
            {formatInteger(summary?.meanBusFactorByCommits)} mean bus factor ·{" "}
            {formatPercentValue(summary?.averageRecentVolatility)} 30-day volatility ·{" "}
            {countLabel(files.length, "file")} audited
          </span>
        }
      />
      <ChangeOwnershipAuditBlock report={report} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4">
          <SectionHeading as="h2">Recent activity</SectionHeading>
          <SurfacePanel className="p-6">
            {peak === undefined ? (
              <BodySm>Recent activity series unavailable.</BodySm>
            ) : (
              <>
                <div className="flex gap-0.5">
                  {activity.map((point) => (
                    <ActivityBar key={point.bucketStartUtcDate} point={point} />
                  ))}
                </div>
                <div className="grid grid-cols-3 pt-2 text-[0.625rem] text-on-surface-variant">
                  {axisLabels.map((point, index) => (
                    <span
                      key={index}
                      className={
                        index === 0 ? "text-left" : index === 1 ? "text-center" : "text-right"
                      }
                    >
                      {point !== undefined && axisLabels.indexOf(point) === index
                        ? activityDate(point)
                        : null}
                    </span>
                  ))}
                </div>
                <BodySm className="mt-3">
                  Peak {formatPercent(peak.volatilityScore)} on {activityDate(peak)}.
                </BodySm>
              </>
            )}
          </SurfacePanel>
        </section>
        <section className="space-y-4">
          <SectionHeading as="h2">Ownership concentration</SectionHeading>
          <SurfacePanel className="space-y-5 p-6">
            <ShareRow label="Shared ownership" value={summary?.sharedOwnershipPercent} />
            <ShareRow
              label="Concentrated ownership"
              value={summary?.concentratedOwnershipPercent}
              tone="bg-primary/70"
            />
            <ShareRow
              label="Single maintainer"
              value={summary?.singleMaintainerPercent}
              tone="bg-error/70"
            />
            <ShareRow
              label="Stale owned files"
              value={summary?.staleOwnedFilesPercent}
              tone="bg-primary/45"
            />
            <BodySm>What this means: {insight(report)}</BodySm>
          </SurfacePanel>
        </section>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="space-y-4">
          <SectionHeading as="h2">Ownership posture</SectionHeading>
          <SurfacePanel className="p-6">
            {posture === null ? (
              <BodySm>Ownership posture is unavailable for this snapshot.</BodySm>
            ) : (
              <>
                <p className="text-on-surface">
                  {posture.title.charAt(0) + posture.title.slice(1).toLowerCase()}
                </p>
                <BodySm>{posture.summary}</BodySm>
                <dl className="mt-4 space-y-3">
                  {[
                    ["Active contributors", formatInteger(posture.activeContributors)],
                    [
                      "Largest contributor share",
                      formatPercentValue(posture.largestContributorSharePercent),
                    ],
                    ["Single-owner modules", formatPercentValue(posture.singleOwnerModulesPercent)],
                  ].map(([label, value]) => (
                    <div className="flex justify-between gap-3 text-sm" key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </SurfacePanel>
        </section>
        <section className="min-w-0 space-y-4">
          <SectionHeading as="h2">Primary knowledge holders</SectionHeading>
          <ReportTableFrame>
            <ReportTable className="w-full table-fixed text-sm">
              <thead>
                <ReportTableRow hover={false} className="bg-surface-container-low">
                  {["Contributor", "Owned files", "Single-maintainer files", "Commit share"].map(
                    (heading, index) => (
                      <ReportTableHeaderCell
                        key={heading}
                        className="px-2 whitespace-normal"
                        sticky={index === 0}
                        align={index ? "right" : "left"}
                      >
                        {heading}
                      </ReportTableHeaderCell>
                    ),
                  )}
                </ReportTableRow>
              </thead>
              <tbody>
                {contributors.map((item) => (
                  <ReportTableRow key={item.authorId}>
                    <ReportTableCell sticky className="px-2">
                      <span className="block truncate" title={item.authorId}>
                        {item.authorId}
                      </span>
                    </ReportTableCell>
                    <ReportTableCell align="right" className="px-2">
                      {formatInteger(item.ownedFiles)}
                    </ReportTableCell>
                    <ReportTableCell align="right" className="px-2">
                      {formatInteger(item.singleMaintainerFiles)}
                    </ReportTableCell>
                    <ReportTableCell align="right" className="px-2">
                      {formatPercentValue(item.totalCommitShare)}
                    </ReportTableCell>
                  </ReportTableRow>
                ))}
              </tbody>
            </ReportTable>
          </ReportTableFrame>
        </section>
      </div>
      <section className="space-y-4">
        <SectionHeading as="h2">Change pressure by workspace</SectionHeading>
        <ReportTableFrame scrollClassName="max-h-[32rem] overflow-auto">
          <ReportTable className="min-w-[64rem] text-sm">
            <thead>
              <ReportTableRow hover={false} className="bg-surface-container-low">
                {[
                  "Workspace",
                  "Commits",
                  "Churn",
                  "Recent commits",
                  "Volatility",
                  "Top author share",
                  "Hotspots",
                  "Coupling",
                ].map((heading, index) => (
                  <ReportTableHeaderCell
                    key={heading}
                    sticky={index === 0}
                    align={index ? "right" : "left"}
                  >
                    {heading}
                  </ReportTableHeaderCell>
                ))}
              </ReportTableRow>
            </thead>
            <tbody>
              {report.workspaces.evolution.map((item) => (
                <ReportTableRow key={item.path}>
                  <ReportTableCell sticky>
                    <span className="break-all">{item.path}</span>
                  </ReportTableCell>
                  <ReportTableCell align="right">{formatInteger(item.commitCount)}</ReportTableCell>
                  <ReportTableCell align="right">{formatInteger(item.churnTotal)}</ReportTableCell>
                  <ReportTableCell align="right">
                    {formatInteger(item.recentCommitCount)}
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatPercent(item.recentVolatility)}
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatPercent(item.topAuthorShareByCommits)}
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatInteger(item.hotspotCount)}
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatInteger(
                      item.internalCouplingPairCount +
                        item.incomingCouplingPairCount +
                        item.outgoingCouplingPairCount,
                    )}
                  </ReportTableCell>
                </ReportTableRow>
              ))}
            </tbody>
          </ReportTable>
        </ReportTableFrame>
      </section>
      <section className="space-y-4">
        <div className="flex flex-wrap justify-between gap-4">
          <SectionHeading as="h2">File ownership distribution</SectionHeading>
          <div className="inline-flex rounded-lg bg-surface-container-high p-1">
            {(["commits", "churn"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={mode === item}
                className={`rounded-lg px-3 py-1 text-sm ${mode === item ? "bg-surface-container-lowest text-on-surface" : "text-on-surface-variant"}`}
                onClick={() => setMode(item)}
              >
                {item === "commits" ? "Commit share" : "Churn share"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-5 xl:grid-cols-3">
          {(["singleMaintainer", "concentrated", "shared"] as const).map((label) => (
            <OwnershipGroup
              key={label}
              label={label}
              files={files.filter((file) => file.ownershipLabel === label)}
              total={files.length}
              mode={mode}
            />
          ))}
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4">
          <SectionHeading as="h2">High churn hotspots</SectionHeading>
          <ReportTableFrame>
            <ReportTable className="min-w-[36rem] text-sm">
              <thead>
                <ReportTableRow hover={false} className="bg-surface-container-low">
                  {["File", "Commits", "Signal"].map((heading, index) => (
                    <ReportTableHeaderCell
                      key={heading}
                      sticky={index === 0}
                      align={index === 1 ? "right" : "left"}
                    >
                      {heading}
                    </ReportTableHeaderCell>
                  ))}
                </ReportTableRow>
              </thead>
              <tbody>
                {churn.map((item) => (
                  <ReportTableRow key={item.target}>
                    <ReportTableCell sticky>
                      <FileTitle path={item.target} />
                    </ReportTableCell>
                    <ReportTableCell align="right">
                      {formatInteger(item.commitCount)}
                    </ReportTableCell>
                    <ReportTableCell>{hotspotSignal(item)}</ReportTableCell>
                  </ReportTableRow>
                ))}
              </tbody>
            </ReportTable>
          </ReportTableFrame>
        </section>
        <section className="space-y-4">
          <SectionHeading as="h2">Co-change relationships</SectionHeading>
          <SurfacePanel className="p-6">
            {pairs.slice(0, 4).map((pair) => (
              <div className="space-y-2 py-3" key={`${pair.fileA}-${pair.fileB}`}>
                <p className="text-sm">
                  {formatPercent(pair.couplingScore)} coupling ·{" "}
                  {pair.couplingScore >= 0.85 ? "Structural debt" : "Hidden dependency"}
                </p>
                <p className="break-all text-sm" title={pair.fileA}>
                  {pair.fileA}
                </p>
                <p className="break-all text-sm" title={pair.fileB}>
                  {pair.fileB}
                </p>
                <BodySm className="break-words">
                  They ship together, so a change to one should review the other.
                </BodySm>
              </div>
            ))}
          </SurfacePanel>
        </section>
      </div>
      <section className="space-y-4">
        <SectionHeading as="h2">Knowledge concentration</SectionHeading>
        <BodySm>Top-author share above 85% marks a module that depends on one contributor.</BodySm>
        <ReportTableFrame>
          <ReportTable className="min-w-[42rem] text-sm">
            <thead>
              <ReportTableRow hover={false} className="bg-surface-container-low">
                {["Module", "Active authors", "Top author share"].map((heading, index) => (
                  <ReportTableHeaderCell
                    key={heading}
                    sticky={index === 0}
                    align={index ? "right" : "left"}
                  >
                    {heading}
                  </ReportTableHeaderCell>
                ))}
              </ReportTableRow>
            </thead>
            <tbody>
              {modules.map((item) => (
                <ReportTableRow key={item.module}>
                  <ReportTableCell sticky>
                    <span className="break-all" title={item.module}>
                      {item.module}
                    </span>
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatInteger(item.activeAuthors)}
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatPercent(item.topAuthorShareByCommits)}
                  </ReportTableCell>
                </ReportTableRow>
              ))}
            </tbody>
          </ReportTable>
        </ReportTableFrame>
      </section>
    </main>
  );
};
