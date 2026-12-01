import { formatInteger } from "./format";

export const countLabel = (count: number, singular: string, plural = `${singular}s`): string =>
  `${formatInteger(count)} ${count === 1 ? singular : plural}`;

export const fileTitleParts = (path: string): { name: string; directory: string } => {
  const slash = path.lastIndexOf("/");
  return { name: path.slice(slash + 1), directory: slash < 0 ? "root" : path.slice(0, slash) };
};
