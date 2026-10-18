export const serializeMatrix = (cells: string[][]) =>
  `{{matrix:${cells.map((row) => row.map((cell) => cell.trim() || "0").join(",")).join(";")}}}`;

export const parseMatrix = (token: string): string[][] | null => {
  const match = token.match(/^\{\{matrix:([^{}\n]+)\}\}$/);
  if (!match) return null;
  const rows = match[1].split(";").map((row) => row.split(",").map((cell) => cell.trim()));
  const columns = rows[0]?.length ?? 0;
  if (!columns || rows.some((row) => row.length !== columns)) return null;
  return rows;
};