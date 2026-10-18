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