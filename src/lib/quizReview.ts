export type QuizMark = boolean | number;
export const markScore = (mark: unknown, points: number): number | undefined => {
  if (typeof mark === "boolean") return mark ? points : 0;
  if (typeof mark === "number" && Number.isFinite(mark) && mark >= 0 && mark <= points) return mark;
  return undefined;
};
export const reviewSummary = (questions: { id: string; points: number }[], marks: Record<string, QuizMark>) => ({
  complete: questions.length > 0 && questions.every((q) => markScore(marks[q.id], q.points) !== undefined),
  score: questions.reduce((sum, q) => sum + (markScore(marks[q.id], q.points) ?? 0), 0),
});