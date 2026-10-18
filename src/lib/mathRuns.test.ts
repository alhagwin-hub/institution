import { describe, expect, it } from "vitest";
import { splitMathRuns } from "./mathRuns";

describe("math expression order", () => {
  it("keeps x²−16 together rather than separating the variable from its exponent", () => {
    expect(splitMathRuns("تحليل كثيرة الحدود التالية x²−16")[1]?.trim()).toBe("x²−16");
  });
  it("keeps the previously supported negative fractions together", () => {
    expect(splitMathRuns("ناتج = [[−3/4]] × [[−2/5]]")[1]?.trim()).toBe("= [[−3/4]] × [[−2/5]]");
  });
});