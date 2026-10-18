import { describe, expect, it } from "vitest";
import { parseMatrix, serializeMatrix } from "./mathMatrix";

describe("matrix notation", () => {
  it("preserves the reference row matrix in left-to-right order", () => {
    expect(parseMatrix(serializeMatrix([["1", "0", "−6"]]))).toEqual([["1", "0", "−6"]]);
  });
  it("preserves the reference column matrix", () => {
    expect(parseMatrix(serializeMatrix([["2"], ["9"]]))).toEqual([["2"], ["9"]]);
  });
  it("preserves a square matrix with negative entries", () => {
    expect(parseMatrix(serializeMatrix([["1", "−3"], ["0", "2"]]))).toEqual([["1", "−3"], ["0", "2"]]);
  });
  it("rejects uneven rows", () => {
    expect(parseMatrix("{{matrix:1,2;3}}" )).toBeNull();
  });
});
import { serializeTable, parseTable } from "./mathMatrix";
describe("statistics table", () => {
  it("round-trips a 2x2 table with Arabic headers", () => {
    const t = serializeTable([["الفئات", "التكرار"], ["2", "7"]]);
    expect(t).toBe("{{table:الفئات,التكرار;2,7}}");
    expect(parseTable(t)).toEqual([["الفئات", "التكرار"], ["2", "7"]]);
  });
});
