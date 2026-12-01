import type { CodeSentinelReport, HealthIssue } from "@codesentinel/reporter";
import type { IconName } from "../components/design/icon";
export { formatScore, formatTimestamp } from "../lib/format";

declare global {
  interface Window {
    __CODESENTINEL_REPORT__?: CodeSentinelReport;
  }
}

export type ScreenId =
  | "executive-overview"
  | "risk-drivers"
  | "hotspots"
  | "architecture"
  | "change-ownership"
  | "dependency-pressure"
  | "health-posture"
  | "compare";

export type ScreenDefinition = {
  id: ScreenId;
  label: string;
  icon: IconName;
  visible?: boolean;
};

export const screens: readonly ScreenDefinition[] = [
  { id: "executive-overview", label: "Executive Overview", icon: "dashboard" },
  { id: "risk-drivers", label: "Risk Drivers", icon: "security" },
  { id: "hotspots", label: "Hotspots", icon: "local_fire_department" },
  { id: "architecture", label: "Architecture", icon: "account_tree" },
  { id: "change-ownership", label: "Change & Ownership", icon: "history" },
  { id: "dependency-pressure", label: "Dependency Pressure", icon: "layers" },
  { id: "health-posture", label: "Health Posture", icon: "health_and_safety" },
  { id: "compare", label: "Compare", icon: "dashboard", visible: false },
];

export const getReport = (): CodeSentinelReport | undefined => window.__CODESENTINEL_REPORT__;

export const RISK_BANDS = [
  { label: "Low", from: 0 },
  { label: "Moderate", from: 20 },
  { label: "Elevated", from: 40 },
  { label: "High", from: 60 },
  { label: "Very high", from: 80 },
] as const;

export const HEALTH_BANDS = [
  { label: "Weak", from: 0 },
  { label: "Watch", from: 40 },
  { label: "Healthy", from: 60 },
  { label: "Strong", from: 80 },
] as const;

export type Band = (typeof RISK_BANDS)[number]["label"] | (typeof HEALTH_BANDS)[number]["label"];
export const getBandIndex = (bands: readonly { from: number }[], value: number): number =>
  bands.reduce((index, band, position) => (value >= band.from ? position : index), 0);
export const getHealthBand = (score: number): (typeof HEALTH_BANDS)[number]["label"] =>
  HEALTH_BANDS[getBandIndex(HEALTH_BANDS, score)]?.label ?? HEALTH_BANDS[0].label;

export const getRiskBand = (score: number): (typeof RISK_BANDS)[number]["label"] =>
  RISK_BANDS[getBandIndex(RISK_BANDS, score)]?.label ?? RISK_BANDS[0].label;

export const getHealthChipLabel = (score: number): string => `${getHealthBand(score)} posture`;

export type DimensionState = {
  value: number | null;
  level: "Critical" | "Moderate" | "Low" | "Unknown";
  label: string;
  toneClassName: string;
};

export const getDimensionState = (value: number | null | undefined): DimensionState => {
  if (value === null || value === undefined) {
    return {
      value: null,
      level: "Unknown",
      label: "Unknown",
      toneClassName: "text-on-surface-variant",
    };
  }
  const band = getRiskBand(value);
  const label = `${band} risk`;
  if (band === "High" || band === "Very high") {
    return { value, level: "Critical", label, toneClassName: "text-error" };
  }
  if (band === "Moderate" || band === "Elevated") {
    return { value, level: "Moderate", label, toneClassName: "text-on-surface" };
  }
  return { value, level: "Low", label, toneClassName: "text-on-surface-variant" };
};

export type ExecutiveCriticalIssue = {
  tag: string;
  title: string;
  copy: string;
  info: string;
};

const humanizePath = (value: string): string =>
  value.split("/").filter(Boolean).slice(-2).join(" / ") || value;

const humanizeMetricId = (value: string): string =>
  value
    .replace(/^health\./, "")
    .split(".")
    .pop()
    ?.replaceAll("_", " ")
    .replace(/\b\w/g, (segment) => segment.toUpperCase()) ?? value;

export const presentHealthDimension = (
  dimension: HealthIssue["dimension"],
  mode: "short" | "full" = "full",
): string => {
  switch (dimension) {
    case "modularity":
      return "Architecture";
    case "changeHygiene":
      return mode === "short" ? "Change" : "Change Hygiene";
    case "testHealth":
      return mode === "short" ? "Quality" : "Quality";
    case "ownershipDistribution":
      return "Ownership";
  }
};

export const presentHealthIssueTitle = (
  issue: HealthIssue,
  mode: "executive" | "health-posture" = "executive",
): string => {
  switch (issue.id) {
    case "health.modularity.cycle_density":
    case "health.modularity.cycle_overlap":
      return "Circular Dependency Pressure";
    case "health.modularity.centrality_concentration":
      return `Heavy Coupling in ${humanizePath(issue.target)}`;
    case "health.modularity.hotspot_overlap":
      return "Structural Hotspot Overlap";
    case "health.change.high_hotspot_overlap":
      return "Hotspot Overlap Pressure";
    case "health.change_hygiene.churn_concentration":
      return `Churn Concentration in ${humanizePath(issue.target)}`;
    case "health.change_hygiene.volatility_concentration":
      return `Volatility Concentration in ${humanizePath(issue.target)}`;
    case "health.change_hygiene.dense_co_change_clusters":
      return "Dense Co-Change Cluster";
    case "health.change.high_recent_volatility":
      return "Volatile Change Window";
    case "health.test_health.low_test_presence":
    case "health.test.low_test_presence":
      return "Low Test Presence";
    case "health.test_health.low_test_ratio":
      return "Test Coverage Gap";
    case "health.ownership.top_author_commit_share":
      return "Ownership Concentration";
    case "health.ownership.single_author_dominance":
      return "Single-Author Dominance";
    case "health.ownership.low_author_entropy":
      return mode === "health-posture" ? "Low Ownership Diversity" : "Narrow Ownership Spread";
    default:
      return humanizeMetricId(issue.id);
  }
};

export const createExecutiveCriticalIssues = (
  report: CodeSentinelReport,
): readonly ExecutiveCriticalIssue[] =>
  report.health.topIssues.slice(0, 3).map((issue) => ({
    tag: presentHealthDimension(issue.dimension, "short"),
    title: presentHealthIssueTitle(issue),
    copy: issue.message,
    info: issue.ruleId === undefined ? issue.signal : issue.ruleId,
  }));

export const downloadReportJson = (report: CodeSentinelReport): void => {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${report.repository.name || "codesentinel-report"}.report.json`;
  anchor.click();
  URL.revokeObjectURL(url);
};
