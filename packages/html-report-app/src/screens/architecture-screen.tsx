import type { CodeSentinelReport } from "@codesentinel/reporter";
import { getDimensionState, getRiskBand, RISK_BANDS } from "../app/report-data";
import { PageIntro } from "../components/design/page-intro";
import {
  ReportTable,
  ReportTableCell,
  ReportTableFrame,
  ReportTableHeaderCell,
  ReportTableRow,
} from "../components/design/report-table";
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

const compact = (value: string): string => value.split("/").filter(Boolean).join(" / ") || value;
const clusterKind = (kind: string): string =>
  ({
    change_coupling: "Change coupling",
    cycle: "Circular pressure",
    high_fan_in: "Fan-in concentration",
    deep_nesting: "Deep nesting",
  })[kind] ?? kind.replaceAll("_", " ");
const Facts = ({ entries }: { entries: readonly { label: string; value: string }[] }) => (
  <SurfacePanel className="space-y-4 p-6">
    {entries.map((entry) => (
      <div key={entry.label}>
        <p className="text-sm text-on-surface-variant">{entry.label}</p>
        <p className="text-lg font-medium">{entry.value}</p>
      </div>
    ))}
  </SurfacePanel>
);

export const ArchitectureScreen = ({ report }: { report: CodeSentinelReport }) => {
  const structural = report.structural;
  const score = report.repository.dimensionScores.structural;
  const metrics = structural.metrics;
  const hotspots = new Map(report.hotspots.map((entry) => [entry.target, entry]));
  const anatomy = [...structural.moduleAnatomy].sort(
    (a, b) => b.fanIn - a.fanIn || a.module.localeCompare(b.module),
  );
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Architecture"
        title={report.repository.name}
        description="Structural pressure: cycles, fan-in and module depth. Lower structural risk is better."
        meta={
          <span>
            Structural risk {formatScore(score)} / 100 ·{" "}
            {score === null ? "n/a" : `${getRiskBand(score)} risk`} ·{" "}
            {countLabel(structural.cycleCount, "circular dependency", "circular dependencies")} ·{" "}
            {countLabel(metrics.edgeCount, "cross-module edge")}
          </span>
        }
      />
      <section className="space-y-4">
        <LabelSm as="p">Structural verdict</LabelSm>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="flex items-baseline gap-2">
              <MetricValue className="text-[3.5rem] leading-none">{formatScore(score)}</MetricValue>
              <MetricUnit>/100</MetricUnit>
              <span className={getDimensionState(score).toneClassName}>
                {getDimensionState(score).label}
              </span>
            </div>
            <BodySm>Lower risk is better.</BodySm>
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
          <Facts
            entries={[
              { label: "Circular dependencies", value: formatInteger(structural.cycleCount) },
              { label: "Coupling density", value: `${formatScore(metrics.couplingDensity)}%` },
              { label: "Entry points", value: formatInteger(metrics.entryPointCount) },
            ]}
          />
        </div>
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Dependency cycles</SectionHeading>
        {structural.cycleDetails.length === 0 ? (
          <BodySm>No circular dependency was detected in this snapshot.</BodySm>
        ) : (
          <SurfacePanel className="p-6">
            {structural.cycleDetails.slice(0, 5).map((cycle) => (
              <div className="py-3" key={cycle.path}>
                <p className="break-all font-medium" title={cycle.path}>
                  {cycle.path}
                </p>
                <p className="text-sm text-on-surface-variant">
                  {countLabel(cycle.size, "component")}
                </p>
                {cycle.nodes.length > 2 && (
                  <p className="break-words text-[0.6875rem] text-on-surface-variant">
                    {cycle.nodes.slice(0, 3).join(" → ")}
                  </p>
                )}
              </div>
            ))}
          </SurfacePanel>
        )}
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Module anatomy</SectionHeading>
        <ReportTableFrame>
          <ReportTable className="min-w-[48rem] text-sm">
            <thead>
              <ReportTableRow hover={false} className="bg-surface-container-low">
                {["Module", "Dependencies", "Fan-in", "Fan-out", "Depth"].map((heading, index) => (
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
              {anatomy.map((entry) => (
                <ReportTableRow key={entry.module}>
                  <ReportTableCell sticky>
                    <span title={entry.module}>{compact(entry.module)}</span>
                  </ReportTableCell>
                  <ReportTableCell align="right">
                    {formatInteger(entry.dependencyCount)}
                  </ReportTableCell>
                  <ReportTableCell align="right">{formatInteger(entry.fanIn)}</ReportTableCell>
                  <ReportTableCell align="right">{formatInteger(entry.fanOut)}</ReportTableCell>
                  <ReportTableCell align="right">{formatInteger(entry.depth)}</ReportTableCell>
                </ReportTableRow>
              ))}
            </tbody>
          </ReportTable>
        </ReportTableFrame>
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Chokepoints</SectionHeading>
        <BodySm>Files with the highest fan-in, in structural order.</BodySm>
        <ReportTableFrame>
          <ReportTable className="min-w-[42rem] text-sm">
            <thead>
              <ReportTableRow hover={false} className="bg-surface-container-low">
                {["Component", "Fan-in", "Change volatility"].map((heading, index) => (
                  <ReportTableHeaderCell
                    key={heading}
                    sticky={index === 0}
                    align={index > 0 ? "right" : "left"}
                  >
                    {heading}
                  </ReportTableHeaderCell>
                ))}
              </ReportTableRow>
            </thead>
            <tbody>
              {structural.fanInOutExtremes.highestFanIn.map((entry) => {
                const hotspot = hotspots.get(entry.file);
                return (
                  <ReportTableRow key={entry.file}>
                    <ReportTableCell sticky>
                      <span className="break-all" title={entry.file}>
                        {entry.file}
                      </span>
                    </ReportTableCell>
                    <ReportTableCell align="right">{formatInteger(entry.value)}</ReportTableCell>
                    <ReportTableCell align="right">
                      {hotspot === undefined ? (
                        <span className="text-on-surface-variant">No change history</span>
                      ) : (
                        formatPercent(hotspot.recentVolatility)
                      )}
                    </ReportTableCell>
                  </ReportTableRow>
                );
              })}
            </tbody>
          </ReportTable>
        </ReportTableFrame>
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Fragile clusters</SectionHeading>
        <SurfacePanel className="p-6">
          {structural.fragileClusters.slice(0, 6).map((cluster) => (
            <div className="grid gap-2 py-2 md:grid-cols-[12rem_1fr]" key={cluster.id}>
              <div>
                <p className="text-base font-medium text-on-surface">{clusterKind(cluster.kind)}</p>
                <p className="text-[0.8125rem] text-on-surface-variant">
                  {countLabel(cluster.files.length, "file")} · structural score{" "}
                  {formatScore(cluster.score)}
                </p>
              </div>
              <div className="space-y-1">
                {cluster.files.slice(0, 3).map((file) => (
                  <p className="truncate text-sm text-on-surface-variant" title={file} key={file}>
                    {file}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </SurfacePanel>
      </section>
      {report.workspaces.structural.length > 0 && (
        <section className="space-y-4">
          <SectionHeading as="h2">Package and app boundaries</SectionHeading>
          <BodySm>
            Structural edges rolled up by workspace. Incoming and outgoing edges reveal where
            package boundaries are carrying cross-workspace coupling.
          </BodySm>
          <ReportTableFrame scrollClassName="max-h-[32rem] overflow-auto">
            <ReportTable className="min-w-[52rem] text-sm">
              <thead>
                <ReportTableRow hover={false} className="bg-surface-container-low">
                  {["Workspace", "Files", "Internal", "Incoming", "Outgoing"].map(
                    (heading, index) => (
                      <ReportTableHeaderCell
                        key={heading}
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
                {report.workspaces.structural.map((workspace) => (
                  <ReportTableRow key={workspace.path}>
                    <ReportTableCell sticky>
                      <span className="block break-all font-medium">{workspace.path}</span>
                      <span className="text-xs text-on-surface-variant">
                        {workspace.name}, {workspace.kind}
                      </span>
                    </ReportTableCell>
                    <ReportTableCell align="right">
                      {formatInteger(workspace.fileCount)}
                    </ReportTableCell>
                    <ReportTableCell align="right">
                      {formatInteger(workspace.internalEdgeCount)}
                    </ReportTableCell>
                    <ReportTableCell align="right">
                      {formatInteger(workspace.incomingEdgeCount)}
                    </ReportTableCell>
                    <ReportTableCell align="right">
                      {formatInteger(workspace.outgoingEdgeCount)}
                    </ReportTableCell>
                  </ReportTableRow>
                ))}
              </tbody>
            </ReportTable>
          </ReportTableFrame>
        </section>
      )}
    </main>
  );
};
