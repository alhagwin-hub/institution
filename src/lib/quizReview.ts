export const reviewSummary = (questions: { id: string; points: number }[], marks: Record<string, boolean>) => ({
  complete: questions.length > 0 && questions.every((q) => typeof marks[q.id] === "boolean"),
  score: questions.reduce((sum, q) => sum + (marks[q.id] === true ? q.points : 0), 0),
});