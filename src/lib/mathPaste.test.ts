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
});
