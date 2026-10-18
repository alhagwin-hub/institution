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
// Statistics tables: bordered grid, cells may be empty, first row is the header.
export const serializeTable = (cells: string[][]) =>
  `{{table:${cells.map((row) => row.map((cell) => cell.replace(/[{},;\n]/g, "").trim()).join(",")).join(";")}}}`;

export const parseTable = (token: string): string[][] | null => {
  const match = token.match(/^\{\{table:([^{}\n]*)\}\}$/);
  if (!match) return null;
  const rows = match[1].split(";").map((row) => row.split(",").map((cell) => cell.trim()));
  const columns = rows[0]?.length ?? 0;
  if (!columns || rows.some((row) => row.length !== columns)) return null;
  return rows;
};
