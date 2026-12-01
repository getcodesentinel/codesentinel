import type { CodeSentinelReport } from "@codesentinel/reporter";
import { getRiskBand, RISK_BANDS } from "../app/report-data";
import { QuietAction } from "../components/design/actions";
import { PageIntro } from "../components/design/page-intro";
import { RankedListRow } from "../components/design/ranked-list-row";
import { DimensionRow } from "../components/design/score-row";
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
import { formatInteger, formatPercent, formatScore } from "../lib/format";

const evidence = (
  report: CodeSentinelReport,
): readonly { label: string; value: number | null; copy: string }[] => {
  const deepest = report.structural.fanInOutExtremes.deepestFiles[0];
  const fanIn = report.structural.fanInOutExtremes.highestFanIn[0];
  const change = report.changeOwnership;
  const external = report.external;
  return [
    {
      label: "Structural pressure",
      value: report.repository.dimensionScores.structural,
      copy: [
        `${countLabel(report.structural.cycleCount, "circular dependency", "circular dependencies")}`,
        deepest === undefined
          ? null
          : `deepest path ${deepest.file} (${countLabel(deepest.value, "level")})`,
        fanIn === undefined
          ? null
          : `highest fan-in ${fanIn.file} (${countLabel(fanIn.value, "importer")})`,
      ]
        .filter(Boolean)
        .join(" · "),
    },
    {
      label: "Change pressure",
      value: report.repository.dimensionScores.evolution,
      copy: change.available
        ? [
            `${countLabel(
              change.recentActivity.reduce((sum, point) => sum + point.commitCount, 0),
              "commit",
            )} in the last ${countLabel(change.metrics.recentWindowDays, "day")}`,
            (() => {
              const share = report.health.trace?.dimensions
                .find((entry) => entry.dimension === "changeHygiene")
                ?.factors.find(
                  (entry) => entry.factorId === "health.change_hygiene.churn_concentration",
                )?.rawMetrics["top10PercentFilesChurnShare"];
              return share == null
                ? null
                : `${formatPercent(share)} of churn in the top 10% of files`;
            })(),
          ]
            .filter(Boolean)
            .join(" · ")
        : "Change history is unavailable in this snapshot.",
    },
    {
      label: "Dependency exposure",
      value: report.repository.dimensionScores.external,
      copy: external.available
        ? `${countLabel(external.riskyDependencies.length, "risky package")} · ${formatInteger(external.singleMaintainerDependencies.length)} with a single maintainer`
        : "Dependency analysis is unavailable in this snapshot.",
    },
  ];
};

export const RiskDriversScreen = ({ report }: { report: CodeSentinelReport }) => {
  const score = report.repository.riskScore;
  const band = getRiskBand(score);
  const tone = band === "High" || band === "Very high" ? "text-error" : "text-on-surface";
  const rows = evidence(report);
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Risk drivers"
        title={report.repository.name}
        description="Four pressure families produce the repository risk score. Lower risk is better."
        meta={
          <span>
            {formatScore(score)} / 100 · {band} risk ·{" "}
            {countLabel(report.hotspots.length, "hotspot")}
          </span>
        }
      />
      <section className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-7">
          <LabelSm as="p">Risk verdict</LabelSm>
          <div className="flex items-baseline gap-2">
            <MetricValue className="text-[3.5rem] leading-none">{formatScore(score)}</MetricValue>
            <MetricUnit>/100</MetricUnit>
            <span className={tone}>{band} risk</span>
          </div>
          <BodySm>
            Lower risk is better. This score is the analyzer&apos;s deterministic 0-100 risk output.
          </BodySm>
          <ThresholdRail
            bands={RISK_BANDS}
            value={score}
            valueLabel={formatScore(score)}
            bandLabel={`${band} risk`}
            direction="risk"
          />
        </div>
        <SurfacePanel className="space-y-5 p-6 lg:col-span-5">
          {rows.map((row) => (
            <DimensionRow key={row.label} label={row.label} value={row.value} />
          ))}
          <DimensionRow
            label="Interaction effects"
            value={report.repository.dimensionScores.interactions}
          />
        </SurfacePanel>
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">What drives each figure</SectionHeading>
        <BodySm>
          Structural, change and dependency pressure, with the evidence behind each figure.
        </BodySm>
        <SurfacePanel className="p-6">
          {rows.map((row) => (
            <div
              className="grid gap-1 py-3 md:grid-cols-[12rem_5rem_minmax(0,1fr)]"
              key={row.label}
            >
              <span className="font-medium">{row.label}</span>
              <span>{formatScore(row.value)}</span>
              {row.copy === "" ? null : (
                <span className="min-w-0 break-words text-[0.8125rem] text-on-surface-variant">
                  {row.copy}
                </span>
              )}
            </div>
          ))}
        </SurfacePanel>
      </section>
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <SectionHeading as="h2">Pressure points</SectionHeading>
          <QuietAction
            type="button"
            onClick={() => {
              window.location.hash = "hotspots";
            }}
          >
            Review all hotspots
          </QuietAction>
        </div>
        {report.hotspots.length === 0 && (
          <BodySm>No hotspot exceeded the analysis threshold in this snapshot.</BodySm>
        )}
        {report.hotspots.slice(0, 5).map((hotspot, index) => (
          <RankedListRow key={hotspot.target} hotspot={hotspot} index={index} />
        ))}
      </section>
    </main>
  );
};
