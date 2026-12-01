import type { CodeSentinelReport } from "@codesentinel/reporter";
import {
  getHealthBand,
  getHealthChipLabel,
  HEALTH_BANDS,
  presentHealthIssueTitle,
  presentHealthDimension,
} from "../app/report-data";
import { PageIntro } from "../components/design/page-intro";
import { SurfacePanel } from "../components/design/surfaces";
import { ThresholdRail } from "../components/design/threshold-rail";
import {
  BodySm,
  LabelSm,
  MetricUnit,
  MetricValue,
  SectionHeading,
} from "../components/design/typography";
import { countLabel } from "../lib/text";
import { formatPercent, formatScore } from "../lib/format";

const traceMetric = (
  report: CodeSentinelReport,
  dimension: string,
  factorId: string,
  metric: string,
): number | null =>
  report.health.trace?.dimensions
    .find((entry) => entry.dimension === dimension)
    ?.factors.find((entry) => entry.factorId === factorId)?.rawMetrics[metric] ?? null;
const issueTags = (dimension: string): string =>
  ({
    modularity: "Refactor · Architecture",
    changeHygiene: "Churn · Coordination",
    testHealth: "Quality · Technical debt",
    ownershipDistribution: "Ownership · Risk mitigation",
  })[dimension] ?? "";

export const HealthPostureScreen = ({ report }: { report: CodeSentinelReport }) => {
  const health = report.health;
  const score = health.healthScore;
  const label = getHealthChipLabel(score);
  const top = health.topIssues[0];
  const heroDescription =
    top === undefined
      ? "No priority issue was detected in this snapshot."
      : `${getHealthChipLabel(score)}. The strongest pressure is currently in ${presentHealthDimension(top.dimension).toLowerCase()}, where ${top.message.charAt(0).toLowerCase()}${top.message.slice(1)}`;
  const dimensions = [
    {
      key: "modularity",
      label: "Modularity",
      value: health.dimensions.modularity,
      raw: traceMetric(report, "modularity", "health.modularity.cycle_density", "cycleCount"),
      evidence: (value: number) =>
        countLabel(value, "circular dependency", "circular dependencies"),
    },
    {
      key: "changeHygiene",
      label: "Change hygiene",
      value: health.dimensions.changeHygiene,
      raw: traceMetric(
        report,
        "changeHygiene",
        "health.change_hygiene.churn_concentration",
        "top10PercentFilesChurnShare",
      ),
      evidence: (value: number) => `${formatPercent(value)} of churn in the top 10% of files`,
    },
    {
      key: "testHealth",
      label: "Test health",
      value: health.dimensions.testHealth,
      raw: traceMetric(
        report,
        "testHealth",
        "health.test_health.test_to_source_ratio",
        "testToSourceRatio",
      ),
      evidence: (value: number) => `${formatPercent(value)} test-to-source ratio`,
    },
    {
      key: "ownershipDistribution",
      label: "Ownership distribution",
      value: health.dimensions.ownershipDistribution,
      raw: traceMetric(
        report,
        "ownershipDistribution",
        "health.ownership.module_single_author_dominance",
        "modulesDominatedBySingleContributorRatio",
      ),
      evidence: (value: number) =>
        `${formatPercent(value)} of modules dominated by one contributor`,
    },
  ];
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Health posture"
        title={report.repository.name}
        description="Health is scored 0-100 across four dimensions. Higher is better."
        meta={
          <span>
            {formatScore(score)} / 100 · {label} ·{" "}
            {countLabel(health.topIssues.length, "priority issue")}
          </span>
        }
      />
      <section className="space-y-4">
        <LabelSm as="p">Health verdict</LabelSm>
        <div className="max-w-3xl space-y-5">
          <div className="flex items-baseline gap-2">
            <MetricValue className="text-[3.5rem] leading-none">{formatScore(score)}</MetricValue>
            <MetricUnit>/100</MetricUnit>
            <span
              className={
                score >= 60 ? "text-tertiary" : score < 40 ? "text-error" : "text-on-surface"
              }
            >
              {label}
            </span>
          </div>
          <BodySm>
            Higher is better. This score aggregates modularity, change hygiene, test health and
            ownership distribution.
          </BodySm>
          <ThresholdRail
            direction="health"
            bands={HEALTH_BANDS}
            value={score}
            valueLabel={formatScore(score)}
            bandLabel={label}
          />
          <BodySm className="break-words">{heroDescription}</BodySm>
        </div>
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Dimensions</SectionHeading>
        <SurfacePanel className="space-y-6 p-6">
          {dimensions.map((dimension) => {
            const band = getHealthBand(dimension.value);
            const tone =
              band === "Strong"
                ? "bg-tertiary"
                : band === "Healthy"
                  ? "bg-primary/70"
                  : band === "Watch"
                    ? "bg-primary/45"
                    : "bg-error/70";
            return (
              <div key={dimension.key} className="space-y-2">
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{dimension.label}</span>
                    <span>
                      {formatScore(dimension.value)} · {band}
                    </span>
                  </div>
                  <div className="h-1.5 bg-surface-container-high">
                    <div
                      className={`h-full ${tone} ${dimension.value > 0 ? "min-w-[2px]" : ""}`}
                      style={{ width: `${Math.max(0, Math.min(100, dimension.value))}%` }}
                    />
                  </div>
                </div>
                {dimension.raw === null ? null : (
                  <BodySm className="break-words">{dimension.evidence(dimension.raw)}</BodySm>
                )}
              </div>
            );
          })}
        </SurfacePanel>
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Priority issues</SectionHeading>
        <BodySm>From the health issues in this snapshot.</BodySm>
        {health.topIssues.length === 0 ? (
          <BodySm>No priority issue was detected in this snapshot.</BodySm>
        ) : (
          <SurfacePanel className="p-6">
            {health.topIssues.map((issue) => (
              <div key={issue.id} className="grid gap-2 py-4 md:grid-cols-[5rem_1fr]">
                <span className={issue.severity === "error" ? "text-error" : "text-on-surface"}>
                  {issue.severity === "error" ? "High" : "Medium"}
                </span>
                <div>
                  <h3 className="font-medium">
                    {presentHealthIssueTitle(issue, "health-posture")}
                  </h3>
                  <BodySm className="break-words">{issue.message}</BodySm>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    {issueTags(issue.dimension)}
                  </p>
                </div>
              </div>
            ))}
          </SurfacePanel>
        )}
      </section>
    </main>
  );
};
