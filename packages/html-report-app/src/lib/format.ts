const LOCALE = "en-US";

const scoreFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const integerFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const timestampFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateFormatter = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric" });

export const formatScore = (value: number | null | undefined): string =>
  value == null ? "n/a" : scoreFormatter.format(value);

export const formatInteger = (value: number | null | undefined): string =>
  value == null ? "n/a" : integerFormatter.format(value);

export const formatSignedScore = (value: number | null | undefined): string =>
  value == null ? "n/a" : `${value > 0 ? "+" : ""}${formatScore(value)}`;

export const formatTimestamp = (iso: string): string => timestampFormatter.format(new Date(iso));

export const formatShortDate = (iso: string): string => dateFormatter.format(new Date(iso));

export const formatFactorContribution = (factor: { label: string; contribution: number }): string =>
  `${factor.label} ${formatScore(factor.contribution)}`;

export const formatPercentValue = (value: number | null | undefined): string => {
  if (value == null) return "n/a";
  if (value > 0 && value < 1) return "<1%";
  return `${Math.round(value)}%`;
};

export const formatPercent = (ratio: number | null | undefined): string =>
  formatPercentValue(ratio == null ? ratio : ratio * 100);
