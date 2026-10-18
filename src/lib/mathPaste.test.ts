import { describe, it, expect } from "vitest";
import { normalizeMathText, htmlToMathText } from "./mathPaste";
describe("Word matrix paste", () => {
  it("linear format becomes matrix", () => {
    expect(normalizeMathText("[■(1&2@3&4)]")).toBe("{{matrix:1,2;3,4}}");
  });
  it("column matrix from Word", () => {
    expect(normalizeMathText("A=[■(3@4@2)]")).toBe("A={{matrix:3;4;2}}");
  });
  it("MathML table becomes matrix", () => {
    expect(htmlToMathText("<p>M</p><math><mtable><mtr><mtd>1</mtd><mtd>2</mtd></mtr><mtr><mtd>3</mtd><mtd>4</mtd></mtr></mtable></math>")).toBe("M\n{{matrix:1,2;3,4}}");
  });
  it("Word OMML matrix (m:m/m:mr/m:e) becomes matrix", () => {
    const omml = '<m:oMath><m:m><m:mr><m:e><m:r><m:t>3</m:t></m:r></m:e></m:mr><m:mr><m:e><m:r><m:t>4</m:t></m:r></m:e></m:mr><m:mr><m:e><m:r><m:t>2</m:t></m:r></m:e></m:mr></m:m></m:oMath>';
    expect(htmlToMathText(omml)).toBe("{{matrix:3;4;2}}");
  });
  it("Word OMML 2x2 matrix becomes matrix", () => {
    const omml = '<m:m><m:mr><m:e><m:t>1</m:t></m:e><m:e><m:t>2</m:t></m:e></m:mr><m:mr><m:e><m:t>3</m:t></m:e><m:e><m:t>4</m:t></m:e></m:mr></m:m>';
    expect(htmlToMathText(omml)).toBe("{{matrix:1,2;3,4}}");
  });
});
