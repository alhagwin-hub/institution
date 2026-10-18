import { expect, it } from "vitest";
import { reviewSummary } from "./quizReview";

it("keeps unreviewed written answers from being approved", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }, { id: "essay", points: 3 }], { choice: true }).complete).toBe(false);
});
it("allows approval of completed automatic marks", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }], { choice: true })).toEqual({ complete: true, score: 2 });
});
it("uses the trainer correction rather than the original automatic mark", () => {
  expect(reviewSummary([{ id: "choice", points: 2 }], { choice: false }).score).toBe(0);
});