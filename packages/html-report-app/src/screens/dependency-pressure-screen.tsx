import type { CodeSentinelReport, RiskyDependencyReportItem } from "@codesentinel/reporter";
import { getDimensionState, getRiskBand, RISK_BANDS } from "../app/report-data";
import { PageIntro } from "../components/design/page-intro";
import {
  ReportTable,
  ReportTableCell,
  ReportTableFrame,
  ReportTableHeaderCell,
  ReportTableRow,
} from "../components/design/report-table";
import { SurfaceInset } from "../components/design/surfaces";
import { ThresholdRail } from "../components/design/threshold-rail";
import {
  BodySm,
  LabelSm,
  MetricUnit,
  MetricValue,
  SectionHeading,
} from "../components/design/typography";
import { countLabel } from "../lib/text";
import { formatInteger, formatScore } from "../lib/format";

const scope = (item: RiskyDependencyReportItem): string =>
  item.dependencyScope === "prod"
    ? "Production"
    : item.dependencyScope === "dev"
      ? "Development"
      : item.direct
        ? "Direct"
        : "Unknown";
const signalLabels = new Map([
  ["abandoned", "Abandoned"],
  ["single_maintainer", "Single maintainer"],
  ["high_fanout", "High fan-out"],
  ["deep_chain", "Deep chain"],
  ["high_centrality", "High centrality"],
  ["metadata_unavailable", "Metadata unavailable"],
]);

const signalLabel = (signal: string): string => {
  const words = signal.replace(/[_-]+/g, " ").toLowerCase();
  return signalLabels.get(signal) ?? words.charAt(0).toUpperCase() + words.slice(1);
};

const ownSignalStatus = (
  item: RiskyDependencyReportItem,
): { label: string; detail: string; danger: boolean } => {
  if (item.ownRiskSignals.includes("abandoned"))
    return {
      label: signalLabel("abandoned"),
      detail:
        item.daysSinceLastRelease === null
          ? "No recent release metadata"
          : `Last release ${countLabel(item.daysSinceLastRelease, "day")} ago`,
      danger: true,
    };
  if (item.ownRiskSignals.includes("single_maintainer"))
    return {
      label: signalLabel("single_maintainer"),
      detail:
        item.maintainerCount === null
          ? "Maintainer concentration risk"
          : `${countLabel(item.maintainerCount, "maintainer")}`,
      danger: true,
    };
  if (item.ownRiskSignals.includes("high_fanout"))
    return {
      label: signalLabel("high_fanout"),
      detail: `${countLabel(item.fanOut, "direct sub-dependency", "direct sub-dependencies")}`,
      danger: true,
    };
  if (item.ownRiskSignals.includes("deep_chain"))
    return {
      label: signalLabel("deep_chain"),
      detail: `Dependency depth ${formatInteger(item.dependencyDepth)}`,
      danger: false,
    };
  if (item.ownRiskSignals.includes("high_centrality"))
    return {
      label: signalLabel("high_centrality"),
      detail: `${countLabel(item.dependentCount, "internal dependent")}`,
      danger: false,
    };
  const firstSignal = item.ownRiskSignals[0] ?? item.riskSignals[0];
  return {
    label: firstSignal === undefined ? "Watch" : signalLabel(firstSignal),
    detail:
      item.riskSignals.length === 0 ? item.reason : item.riskSignals.map(signalLabel).join(", "),
    danger: false,
  };
};

const status = (item: RiskyDependencyReportItem) => {
  const signal = ownSignalStatus(item);
  if (item.inheritedRiskSignals.length === 0) return signal;
  return {
    ...signal,
    detail: `${signal.detail} · Inherited: ${item.inheritedRiskSignals.map(signalLabel).join(", ")}`,
  };
};

export const DependencyPressureScreen = ({ report }: { report: CodeSentinelReport }) => {
  const external = report.external;
  const metrics = external.available ? external.metrics : null;
  const score = report.repository.dimensionScores.external;
  const rows = external.available ? external.riskyDependencies : [];
  const positive = rows.filter((item) => item.riskSignals.length > 0).length;
  const highestRisk = rows[0];
  const central = external.available ? external.centralityRanking[0] : undefined;
  const heaviest = [...rows].sort(
    (a, b) =>
      b.transitiveDependencyCount - a.transitiveDependencyCount || a.name.localeCompare(b.name),
  )[0];
  const recommendations = [
    highestRisk &&
      `Audit ${highestRisk.name} first: it is the highest-risk dependency in this snapshot, with a risk score of ${formatScore(highestRisk.score)} and ${countLabel(highestRisk.riskSignals.length, "flagged signal")}.`,
    central &&
      `The central package, ${central.name}, has ${countLabel(central.dependents, "internal dependent")}.`,
    heaviest &&
      `The heaviest entry in the risk table, ${heaviest.name}, pulls in ${countLabel(heaviest.transitiveDependencyCount, "transitive package")}.`,
  ];
  const reason = !external.available
    ? external.reason === "package_json_not_found"
      ? "No package manifest was found, so dependency analysis could not run."
      : external.reason === "lockfile_not_found"
        ? "A supported lockfile was not found, so transitive dependency pressure could not be calculated."
        : external.reason === "unsupported_lockfile_format"
          ? "The repository uses a lockfile format that is not currently supported by CodeSentinel."
          : "The dependency snapshot could not be parsed into a deterministic external analysis."
    : "";
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Dependency pressure"
        title={report.repository.name}
        description="External supply-chain pressure: abandoned packages, single maintainers, transitive burden and centrality. Lower is better."
        meta={
          <span>
            {formatInteger(metrics?.directDependencies)} direct ·{" "}
            {formatInteger(metrics?.transitiveDependencies)} transitive ·{" "}
            {countLabel(rows.length, "risky package")}
          </span>
        }
      />
      {!external.available ? (
        <SurfaceInset className="space-y-2 p-6">
          <SectionHeading as="h2">Dependency analysis is unavailable</SectionHeading>
          <BodySm>{reason}</BodySm>
        </SurfaceInset>
      ) : (
        <>
          <section className="space-y-4">
            <LabelSm as="p">Dependency verdict</LabelSm>
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="space-y-5">
                <div className="flex items-baseline gap-2">
                  <MetricValue className="text-[3.5rem] leading-none">
                    {formatScore(score)}
                  </MetricValue>
                  <MetricUnit>/100</MetricUnit>
                  <span className={getDimensionState(score).toneClassName}>
                    {getDimensionState(score).label}
                  </span>
                </div>
                <BodySm>
                  Lower risk is better. This figure is the analyzer&apos;s external-risk dimension.
                </BodySm>
                {score === null ? null : (
                  <ThresholdRail
                    direction="risk"
                    bands={RISK_BANDS}
                    value={score}
                    valueLabel={formatScore(score)}
                    bandLabel={`${getRiskBand(score)} risk`}
                  />
                )}
              </div>
              <SurfaceInset className="space-y-4 p-6">
                {(
                  [
                    ["Direct dependencies", external.metrics.directDependencies],
                    ["Development dependencies", external.metrics.directDevelopmentDependencies],
                    ["Dependency depth", external.metrics.dependencyDepth],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <p className="text-sm text-on-surface-variant">{label}</p>
                    <p className="text-lg font-medium">{formatInteger(value)}</p>
                  </div>
                ))}
              </SurfaceInset>
            </div>
          </section>
          <section className="space-y-4">
            <SectionHeading as="h2">Transitive burden</SectionHeading>
            <SurfaceInset className="space-y-4 p-6">
              {(
                [
                  ["Transitive packages", external.metrics.transitiveDependencies],
                  ["Direct packages", external.metrics.directDependencies],
                  ["Dependency depth", external.metrics.dependencyDepth],
                ] as const
              ).map(([label, value]) => (
                <div className="flex justify-between gap-4" key={label}>
                  <span>{label}</span>
                  <span>{formatInteger(value)}</span>
                </div>
              ))}
              <BodySm>
                {formatInteger(external.metrics.directProductionDependencies)} production ·{" "}
                {formatInteger(external.metrics.directDevelopmentDependencies)} development
              </BodySm>
            </SurfaceInset>
          </section>
          <section className="space-y-4">
            <SectionHeading as="h2">High-risk packages</SectionHeading>
            <BodySm>Ranked by the analyzer&apos;s dependency risk score.</BodySm>
            <BodySm>
              {formatInteger(positive)} with risk signals · {formatInteger(rows.length - positive)}{" "}
              without
            </BodySm>
            <ul className="space-y-4 md:hidden">
              {rows.map((item) => {
                const signal = status(item);
                return (
                  <li key={item.name} className="space-y-1 rounded-lg bg-surface-container-low p-4">
                    <p className="font-medium [overflow-wrap:anywhere]">
                      {item.name}
                      {item.resolvedVersion === null ? "" : ` · ${item.resolvedVersion}`}
                    </p>
                    <BodySm>
                      Risk {formatScore(item.score)} · {signal.label} ·{" "}
                      {countLabel(item.transitiveDependencyCount, "transitive package")}
                    </BodySm>
                    <BodySm className="break-words">{signal.detail}</BodySm>
                  </li>
                );
              })}
            </ul>
            <ReportTableFrame className="hidden md:block">
              <ReportTable className="min-w-[62rem] text-sm">
                <thead>
                  <ReportTableRow hover={false} className="bg-surface-container-low">
                    {[
                      "Package",
                      "Scope",
                      "Risk score",
                      "Signal",
                      "Transitive packages",
                      "Detail",
                    ].map((heading, index) => (
                      <ReportTableHeaderCell
                        key={heading}
                        sticky={index === 0}
                        align={index === 2 || index === 4 ? "right" : "left"}
                      >
                        {heading}
                      </ReportTableHeaderCell>
                    ))}
                  </ReportTableRow>
                </thead>
                <tbody>
                  {rows.map((item) => {
                    const signal = status(item);
                    return (
                      <ReportTableRow key={item.name}>
                        <ReportTableCell sticky>
                          <span className="break-all font-medium">{item.name}</span>
                        </ReportTableCell>
                        <ReportTableCell>{scope(item)}</ReportTableCell>
                        <ReportTableCell align="right">{formatScore(item.score)}</ReportTableCell>
                        <ReportTableCell
                          className={signal.danger ? "text-error" : "text-on-surface"}
                        >
                          {signal.label}
                        </ReportTableCell>
                        <ReportTableCell align="right">
                          {formatInteger(item.transitiveDependencyCount)}
                        </ReportTableCell>
                        <ReportTableCell className="break-words">{signal.detail}</ReportTableCell>
                      </ReportTableRow>
                    );
                  })}
                </tbody>
              </ReportTable>
            </ReportTableFrame>
          </section>
          <section className="space-y-4">
            <SectionHeading as="h2">Workspace exposure</SectionHeading>
            <ReportTableFrame scrollClassName="max-h-[32rem] overflow-auto">
              <ReportTable className="min-w-[58rem] text-sm">
                <thead>
                  <ReportTableRow hover={false} className="bg-surface-container-low">
                    {[
                      "Workspace",
                      "Direct",
                      "Shared",
                      "High risk",
                      "Transitive exposure",
                      "Top dependencies",
                    ].map((heading, index) => (
                      <ReportTableHeaderCell
                        key={heading}
                        sticky={index === 0}
                        align={index > 0 && index < 5 ? "right" : "left"}
                      >
                        {heading}
                      </ReportTableHeaderCell>
                    ))}
                  </ReportTableRow>
                </thead>
                <tbody>
                  {report.workspaces.external.map((workspace) => (
                    <ReportTableRow key={workspace.path}>
                      <ReportTableCell sticky>
                        <span className="break-all">{workspace.path}</span>
                      </ReportTableCell>
                      <ReportTableCell align="right">
                        {formatInteger(workspace.directDependencies)}
                      </ReportTableCell>
                      <ReportTableCell align="right">
                        {formatInteger(workspace.sharedDependencies.length)}
                      </ReportTableCell>
                      <ReportTableCell align="right">
                        {formatInteger(
                          workspace.highRiskDependencies.length +
                            workspace.highRiskDevelopmentDependencies.length,
                        )}
                      </ReportTableCell>
                      <ReportTableCell align="right">
                        {formatInteger(workspace.transitiveExposureDependencies.length)}
                      </ReportTableCell>
                      <ReportTableCell>
                        {workspace.dependencyNames.slice(0, 3).join(", ")}
                        {workspace.dependencyNames.length > 3
                          ? ` +${formatInteger(workspace.dependencyNames.length - 3)}`
                          : ""}
                      </ReportTableCell>
                    </ReportTableRow>
                  ))}
                </tbody>
              </ReportTable>
            </ReportTableFrame>
          </section>
          <section className="space-y-4">
            <SectionHeading as="h2">Next steps</SectionHeading>
            <SurfaceInset className="space-y-3 p-6">
              {recommendations.map((copy) =>
                copy === undefined ? null : <BodySm key={copy}>{copy}</BodySm>,
              )}
            </SurfaceInset>
          </section>
        </>
      )}
    </main>
  );
};
