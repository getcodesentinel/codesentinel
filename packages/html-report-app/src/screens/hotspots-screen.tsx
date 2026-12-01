import { useDeferredValue, useState } from "react";
import type { CodeSentinelReport } from "@codesentinel/reporter";
import { getRiskBand } from "../app/report-data";
import { PageIntro } from "../components/design/page-intro";
import {
  ReportTable,
  ReportTableCell,
  ReportTableFrame,
  ReportTableHeaderCell,
  ReportTableRow,
} from "../components/design/report-table";
import { SurfacePanel } from "../components/design/surfaces";
import { BodySm, LabelSm, SectionHeading } from "../components/design/typography";
import { countLabel, fileTitleParts } from "../lib/text";
import { formatFactorContribution, formatInteger, formatScore } from "../lib/format";

const compactModule = (value: string): string =>
  value.split("/").filter(Boolean).slice(-2).join(" / ") || value;

export const HotspotsScreen = ({ report }: { report: CodeSentinelReport }) => {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query).trim().toLowerCase();
  const visible = report.hotspots.filter(
    (item) =>
      item.target.toLowerCase().includes(deferredQuery) ||
      item.module.toLowerCase().includes(deferredQuery),
  );
  const top = report.hotspots[0];
  const commitSum = report.hotspots.reduce<number | null>(
    (sum, item) => (item.commitCount === null ? sum : (sum ?? 0) + item.commitCount),
    null,
  );
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 p-4 md:gap-16 md:p-8">
      <PageIntro
        label="Hotspots"
        title={report.repository.name}
        description="Files that combine structural pressure with change pressure. Higher scores mean more of both."
        meta={
          <span>
            {countLabel(report.hotspots.length, "hotspot")} · top score {formatScore(top?.score)}
            {commitSum === null ? "" : ` · ${countLabel(commitSum, "commit")}`}
          </span>
        }
      />
      <section className="space-y-4">
        <SectionHeading as="h2">Ranked hotspots</SectionHeading>
        <BodySm>Sorted by risk score, highest first.</BodySm>
        <label className="block max-w-sm space-y-2">
          <LabelSm as="span">Search hotspots</LabelSm>
          <input
            type="search"
            placeholder="Search by path or module"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded-lg bg-surface-container-low px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          />
        </label>
        {report.hotspots.length === 0 ? (
          <BodySm>No hotspot exceeded the analysis threshold in this snapshot.</BodySm>
        ) : (
          <>
            <ul className="space-y-4 md:hidden">
              {visible.map((hotspot) => (
                <li
                  key={hotspot.target}
                  className="space-y-1 bg-surface-container-low p-4 rounded-lg"
                >
                  <p className="font-medium [overflow-wrap:anywhere]" title={hotspot.target}>
                    {hotspot.target}
                  </p>
                  <BodySm>{compactModule(hotspot.module)}</BodySm>
                  <BodySm>
                    {formatScore(hotspot.score)} · {getRiskBand(hotspot.score)} risk ·{" "}
                    {hotspot.commitCount === null
                      ? "n/a commits"
                      : countLabel(hotspot.commitCount, "commit")}{" "}
                    · {formatInteger(hotspot.churnTotal)} churn ·{" "}
                    {hotspot.ownerCount === null
                      ? "n/a owners"
                      : countLabel(hotspot.ownerCount, "owner")}
                  </BodySm>
                  <BodySm>
                    {hotspot.topFactors.slice(0, 2).map(formatFactorContribution).join(" · ")}
                  </BodySm>
                </li>
              ))}
            </ul>
            <ReportTableFrame className="hidden md:block">
              <ReportTable className="min-w-[58rem] text-sm">
                <thead>
                  <ReportTableRow hover={false} className="bg-surface-container-low">
                    {["File", "Score", "Band", "Commits", "Churn", "Owners", "Top factors"].map(
                      (heading, index) => (
                        <ReportTableHeaderCell
                          key={heading}
                          sticky={index === 0}
                          align={
                            index === 1 || index === 3 || index === 4 || index === 5
                              ? "right"
                              : "left"
                          }
                        >
                          {heading}
                        </ReportTableHeaderCell>
                      ),
                    )}
                  </ReportTableRow>
                </thead>
                <tbody>
                  {visible.map((hotspot) => {
                    const band = getRiskBand(hotspot.score);
                    const path = fileTitleParts(hotspot.target);
                    return (
                      <ReportTableRow key={hotspot.target}>
                        <ReportTableCell sticky>
                          <span className="block truncate font-medium" title={hotspot.target}>
                            {path.name}
                          </span>
                          <span
                            className="block truncate text-xs text-on-surface-variant"
                            title={path.directory}
                          >
                            {path.directory}
                          </span>
                          <span className="block text-[0.6875rem] text-on-surface-variant">
                            {compactModule(hotspot.module)}
                          </span>
                        </ReportTableCell>
                        <ReportTableCell align="right">
                          {formatScore(hotspot.score)}
                        </ReportTableCell>
                        <ReportTableCell
                          className={
                            band === "High" || band === "Very high"
                              ? "text-error"
                              : "text-on-surface"
                          }
                        >
                          {band} risk
                        </ReportTableCell>
                        <ReportTableCell align="right">
                          {formatInteger(hotspot.commitCount)}
                        </ReportTableCell>
                        <ReportTableCell align="right">
                          {formatInteger(hotspot.churnTotal)}
                        </ReportTableCell>
                        <ReportTableCell align="right">
                          {formatInteger(hotspot.ownerCount)}
                        </ReportTableCell>
                        <ReportTableCell>
                          {hotspot.topFactors.slice(0, 2).map(formatFactorContribution).join(" · ")}
                        </ReportTableCell>
                      </ReportTableRow>
                    );
                  })}
                </tbody>
              </ReportTable>
            </ReportTableFrame>
          </>
        )}
      </section>
      <section className="space-y-4">
        <SectionHeading as="h2">Workspace hotspots</SectionHeading>
        <BodySm>
          Highest-risk files per workspace, so triage can start at the package boundary.
        </BodySm>
        <SurfacePanel className="p-6">
          {report.workspaces.risk.map((workspace) => (
            <div
              className="grid gap-2 py-4 md:grid-cols-[minmax(0,1fr)_auto_2fr]"
              key={workspace.path}
            >
              <span className="break-all font-medium">{workspace.path}</span>
              {workspace.fileCount === 0 || workspace.topFiles.length === 0 ? (
                <BodySm>No scored files</BodySm>
              ) : (
                <>
                  <span className="text-sm text-on-surface-variant">
                    {countLabel(workspace.fileCount, "file")} · peak{" "}
                    {formatScore(workspace.peakFileRisk)}
                  </span>
                  <div className="space-y-1">
                    {workspace.topFiles.slice(0, 3).map((file) => (
                      <div className="flex justify-between gap-3 text-sm" key={file.file}>
                        <span className="break-all" title={file.file}>
                          {file.file}
                        </span>
                        <span>{formatScore(file.score)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </SurfacePanel>
      </section>
    </main>
  );
};
