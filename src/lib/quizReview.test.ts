import { expect, it } from "vitest";
import { reviewSummary } from "./quizReview";

it("keeps unreviewed written answers from being approved", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }, { id: "essay", points: 3 }], { choice: true }).complete).toBe(false);
});
it("allows approval of completed automatic marks", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }], { choice: true })).toEqual({ complete: true, score: 2 });
});
it("allows provisional essay marks to be reviewed and approved", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }, { id: "essay", points: 3 }], { choice: true, essay: true })).toEqual({ complete: true, score: 5 });
});
it("lets the trainer reject an automatically correct essay before approval", () => {
  expect(reviewSummary([{ id: "essay", points: 3 }], { essay: false })).toEqual({ complete: true, score: 0 });
});
it("uses the trainer correction rather than the original automatic mark", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }], { choice: false }).score).toBe(0);
});
it("awards the trainer's partial grade instead of full credit", () => {
  expect(reviewSummary([{ id: "essay", points: 3 }], { essay: 1.5 })).toEqual({ complete: true, score: 1.5 });
});
it("rejects grades exceeding the question maximum", () => {
  expect(reviewSummary([{ id: "essay", points: 3 }], { essay: 4 }).complete).toBe(false);
});
it("rejects negative and nonfinite grades", () => {
  for (const essay of [-1, NaN, Infinity]) expect(reviewSummary([{ id: "essay", points: 3 }], { essay }).complete).toBe(false);
});
it("accepts an explicit zero grade", () => {
  expect(reviewSummary([{ id: "essay", points: 3 }], { essay: 0 })).toEqual({ complete: true, score: 0 });
});