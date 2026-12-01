import type { CodeSentinelReport, HotspotReportItem } from "@codesentinel/reporter";
import {
  createExecutiveCriticalIssues,
  getDimensionState,
  getHealthChipLabel,
  getRiskBand,
} from "../app/report-data";
import { QuietAction } from "../components/design/actions";
import { IssueCard } from "../components/design/issue-card";
import { PageIntro } from "../components/design/page-intro";
import { SurfaceInset, SurfacePanel } from "../components/design/surfaces";
import {
  BodySm,
  LabelSm,
  MetaLabel,
  MetricUnit,
  MetricValue,
  SectionHeading,
} from "../components/design/typography";
import { formatFactorContribution, formatInteger, formatScore } from "../lib/format";

type ExecutiveOverviewScreenProps = { report: CodeSentinelReport };

const navigateToScreen = (screen: string): void => {
  window.location.hash = screen;
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const getCurrentFocus = (report: CodeSentinelReport): string =>
  report.repository.name ||
  report.repository.targetPath.split("/").filter(Boolean).pop() ||
  "repository";

const getHeroSummary = (report: CodeSentinelReport): string => {
  const firstHotspot = report.hotspots[0];
  if (firstHotspot !== undefined) {
    return `Risk concentrates in ${firstHotspot.module}. The files below carry most of this snapshot's structural and change pressure.`;
  }
  return "This snapshot surfaced no hotspot above the analysis threshold.";
};

const hasWorkspaceSummary = (report: CodeSentinelReport): boolean =>
  report.workspaces.risk.length > 0 ||
  report.workspaces.structural.length > 0 ||
  report.workspaces.evolution.length > 0 ||
  report.workspaces.external.length > 0;

const riskBands = ["Low", "Moderate", "Elevated", "High", "Very high"] as const;

const DimensionRow = ({ label, value }: { label: string; value: number | null | undefined }) => {
  const state = getDimensionState(value);
  const barTone =
    state.level === "Critical"
      ? "bg-error/70"
      : state.level === "Moderate"
        ? "bg-primary/60"
        : "bg-primary/25";
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-3 text-sm">
        <span className="font-medium text-on-surface">{label}</span>
        <span className="text-on-surface">{formatScore(state.value)}</span>
        <span className={`min-w-24 text-right text-xs ${state.toneClassName}`}>{state.label}</span>
      </div>
      <div className="h-1 w-full bg-surface-container-high" aria-hidden="true">
        <div
          className={`h-full ${barTone}`}
          style={{ width: `${Math.max(0, Math.min(100, state.value ?? 0))}%` }}
        />
      </div>
    </div>
  );
};

const hotspotEvidence = (hotspot: HotspotReportItem): string =>
  hotspot.commitCount === null && hotspot.churnTotal === null
    ? "No change history"
    : `${formatInteger(hotspot.commitCount)} commits · ${formatInteger(hotspot.churnTotal)} churn`;

const decisionEvidence = ({ commitCount, churnTotal, score }: HotspotReportItem): string =>
  [
    commitCount === null ? null : `${formatInteger(commitCount)} commits`,
    churnTotal === null ? null : `${formatInteger(churnTotal)} churn`,
    score === null ? null : `risk ${formatScore(score)}`,
  ]
    .filter((part) => part !== null)
    .join(" · ") || "No change history in this snapshot.";

export const ExecutiveOverviewScreen = ({ report }: ExecutiveOverviewScreenProps) => {
  const firstHotspot = report.hotspots[0];
  const criticalIssues = createExecutiveCriticalIssues(report);
  const riskScore = report.repository.riskScore;
  const riskBand = getRiskBand(riskScore);
  const riskTone =
    riskBand === "Low"
      ? "text-on-surface-variant"
      : riskBand === "Moderate"
        ? "text-on-surface"
        : "text-error";
  const railTone =
    riskBand === "Low" ? "bg-primary/35" : riskBand === "Moderate" ? "bg-primary/60" : "bg-error";

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Executive overview"
        title={getCurrentFocus(report)}
        description={getHeroSummary(report)}
        meta={
          <span>
            {formatInteger(report.hotspots.length)} hotspots ·{" "}
            {formatInteger(criticalIssues.length)} priority issues
          </span>
        }
      />

      <section className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <LabelSm as="p">Risk verdict</LabelSm>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <div className="flex items-baseline gap-2">
              <MetricValue className="text-[3.5rem] leading-none tracking-[-0.02em]">
                {formatScore(riskScore)}
              </MetricValue>
              <MetricUnit className="text-base">/100</MetricUnit>
            </div>
            <span className={`text-lg font-medium ${riskTone}`}>{riskBand}</span>
          </div>
          <BodySm>
            Lower risk is better. This score is the analyzer's deterministic 0-100 risk output.
          </BodySm>
          <div
            className="space-y-2"
            role="img"
            title={`Risk ${formatScore(riskScore)} of 100, ${riskBand.toLowerCase()} band`}
            aria-label={`Risk ${formatScore(riskScore)} of 100, ${riskBand.toLowerCase()} band`}
          >
            <div className="grid h-3 grid-cols-5 gap-1 overflow-hidden rounded-[2px]">
              {riskBands.map((band) => (
                <span
                  className={band === riskBand ? railTone : "bg-surface-container-high"}
                  key={band}
                />
              ))}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {riskBands.map((band) => (
                <span
                  className={`text-[0.6875rem] whitespace-nowrap text-on-surface-variant ${
                    band === "Low"
                      ? "text-left"
                      : band === "Very high"
                        ? "col-start-5 text-right"
                        : "hidden text-center sm:block"
                  }`}
                  key={band}
                >
                  {band}
                </span>
              ))}
            </div>
          </div>
          {report.diff !== undefined && report.diff.riskScoreDelta !== 0 && (
            <BodySm>
              Risk {formatScore(Math.abs(report.diff.riskScoreDelta))} points{" "}
              {report.diff.riskScoreDelta > 0 ? "higher" : "lower"} than the baseline snapshot
            </BodySm>
          )}
          {firstHotspot !== undefined && (
            <SurfaceInset className="min-w-0 space-y-2 bg-surface-container p-5">
              <LabelSm as="p">Start here</LabelSm>
              <p
                className="min-w-0 break-all font-medium text-on-surface"
                title={firstHotspot.target}
              >
                {firstHotspot.target}
              </p>
              <p className="text-[0.8125rem] text-on-surface-variant">
                {decisionEvidence(firstHotspot)}
              </p>
              {firstHotspot.topFactors.length > 0 && (
                <p className="text-[0.8125rem] text-on-surface-variant">
                  {firstHotspot.topFactors.slice(0, 2).map(formatFactorContribution).join(" · ")}
                </p>
              )}
              {firstHotspot.suggestedActions.length > 0 && (
                <p className="text-[0.8125rem] text-on-surface">
                  Next: {firstHotspot.suggestedActions[0]}
                </p>
              )}
              <QuietAction onClick={() => navigateToScreen("hotspots")} type="button">
                Review this file
              </QuietAction>
            </SurfaceInset>
          )}
        </div>
        <SurfacePanel className="min-w-0 space-y-6 border-0 bg-surface-container-low p-6 shadow-none lg:col-span-5">
          <LabelSm as="p">Health posture</LabelSm>
          <div className="flex flex-wrap items-baseline gap-2">
            <MetricValue className="text-[2.5rem] leading-none">
              {formatScore(report.health.healthScore)}
            </MetricValue>
            <MetricUnit className="text-base">/100</MetricUnit>
            <span className="ml-2 text-sm font-medium text-tertiary">
              {getHealthChipLabel(report.health.healthScore)}
            </span>
          </div>
          <div className="space-y-5">
            <DimensionRow
              label="Structural pressure"
              value={report.repository.dimensionScores.structural}
            />
            <DimensionRow
              label="Change pressure"
              value={report.repository.dimensionScores.evolution}
            />
            <DimensionRow
              label="Dependency exposure"
              value={report.repository.dimensionScores.external}
            />
            <DimensionRow
              label="Interaction effects"
              value={report.repository.dimensionScores.interactions}
            />
          </div>
        </SurfacePanel>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <LabelSm as="p">Pressure points</LabelSm>
            <SectionHeading as="h2">Top files by risk</SectionHeading>
          </div>
          <QuietAction onClick={() => navigateToScreen("hotspots")} type="button">
            Review all hotspots
          </QuietAction>
        </div>
        {report.hotspots.length === 0 ? (
          <BodySm className="text-on-surface-variant">
            No hotspot exceeded the analysis threshold in this snapshot.
          </BodySm>
        ) : (
          <div>
            {report.hotspots.slice(0, 5).map((hotspot, index) => (
              <div
                className={`${index > 0 ? "border-t border-outline-variant/10" : ""} py-4`}
                key={hotspot.target}
              >
                <div className="grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-3 md:grid-cols-[2.5rem_minmax(0,1fr)_auto_4rem]">
                  <LabelSm>#{index + 1}</LabelSm>
                  <span
                    className="min-w-0 break-all font-medium text-on-surface"
                    title={hotspot.target}
                  >
                    {hotspot.target}
                  </span>
                  <span className="col-start-2 text-[0.8125rem] text-on-surface-variant md:col-start-3">
                    {hotspotEvidence(hotspot)}
                  </span>
                  <span className="col-start-3 row-start-1 text-right font-medium text-on-surface md:col-start-4">
                    {formatScore(hotspot.score)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {hasWorkspaceSummary(report) && (
        <section className="space-y-4">
          <div className="max-w-2xl space-y-2">
            <div>
              <MetaLabel>Monorepo Overview</MetaLabel>
              <SectionHeading as="h2">Workspace pressure points</SectionHeading>
            </div>
            <BodySm className="text-on-surface-variant">
              Workspace rankings combine structural ownership, risk scoring, git evolution, and
              external dependency exposure where each signal is available.
            </BodySm>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <SurfacePanel className="min-w-0 space-y-3 p-5 shadow-none">
              <LabelSm as="h3" className="tracking-widest">
                Top Risk
              </LabelSm>
              {report.workspaces.risk.slice(0, 3).map((workspace) => (
                <div
                  className="flex min-w-0 items-center justify-between gap-3"
                  key={workspace.path}
                >
                  <span className="min-w-0 break-all text-sm font-medium text-on-surface">
                    {workspace.path}
                  </span>
                  <span className="shrink-0 text-sm font-bold text-error">
                    {formatScore(workspace.score)}
                  </span>
                </div>
              ))}
              {report.workspaces.risk.length === 0 && (
                <BodySm className="text-on-surface-variant">No workspace risk scores.</BodySm>
              )}
            </SurfacePanel>

            <SurfacePanel className="min-w-0 space-y-3 p-5 shadow-none">
              <LabelSm as="h3" className="tracking-widest">
                Coupling
              </LabelSm>
              {report.workspaces.structural.slice(0, 3).map((workspace) => (
                <div className="space-y-1" key={workspace.path}>
                  <div className="min-w-0 break-all text-sm font-medium text-on-surface">
                    {workspace.path}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {formatInteger(workspace.incomingEdgeCount)} in •{" "}
                    {formatInteger(workspace.outgoingEdgeCount)} out
                  </div>
                </div>
              ))}
              {report.workspaces.structural.length === 0 && (
                <BodySm className="text-on-surface-variant">No workspace coupling data.</BodySm>
              )}
            </SurfacePanel>

            <SurfacePanel className="min-w-0 space-y-3 p-5 shadow-none">
              <LabelSm as="h3" className="tracking-widest">
                Evolution
              </LabelSm>
              {report.workspaces.evolution.slice(0, 3).map((workspace) => (
                <div className="space-y-1" key={workspace.path}>
                  <div className="min-w-0 break-all text-sm font-medium text-on-surface">
                    {workspace.path}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {formatInteger(workspace.commitCount)} commits •{" "}
                    {formatInteger(workspace.churnTotal)} churn
                  </div>
                </div>
              ))}
              {report.workspaces.evolution.length === 0 && (
                <BodySm className="text-on-surface-variant">No workspace evolution data.</BodySm>
              )}
            </SurfacePanel>

            <SurfacePanel className="min-w-0 space-y-3 p-5 shadow-none">
              <LabelSm as="h3" className="tracking-widest">
                Dependencies
              </LabelSm>
              {report.workspaces.external.slice(0, 3).map((workspace) => (
                <div className="space-y-1" key={workspace.path}>
                  <div className="min-w-0 break-all text-sm font-medium text-on-surface">
                    {workspace.path}
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {formatInteger(workspace.directDependencies)} direct •{" "}
                    {formatInteger(workspace.sharedDependencies.length)} shared
                  </div>
                </div>
              ))}
              {report.workspaces.external.length === 0 && (
                <BodySm className="text-on-surface-variant">No workspace dependency data.</BodySm>
              )}
            </SurfacePanel>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="max-w-2xl space-y-2">
          <LabelSm as="p">Findings</LabelSm>
          <SectionHeading as="h2">Top critical issues</SectionHeading>
          <BodySm>
            Drawn from the health posture issues in this snapshot, highest severity first.
          </BodySm>
        </div>
        {criticalIssues.length === 0 ? (
          <BodySm className="text-on-surface-variant">No critical issues in this snapshot.</BodySm>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {criticalIssues.map((issue) => (
              <IssueCard
                copy={issue.copy}
                key={`${issue.tag}-${issue.title}`}
                tag={issue.tag}
                title={issue.title}
              />
            ))}
          </div>
        )}
        <QuietAction onClick={() => navigateToScreen("health-posture")} type="button">
          View all {formatInteger(report.health.topIssues.length)} findings
        </QuietAction>
      </section>
    </main>
  );
};
