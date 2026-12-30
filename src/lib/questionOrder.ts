/** Move the complete question, keeping its answer key, media and persisted ID. */
export function moveQuestion<T>(questions: T[], from: number, to: number): T[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= questions.length || to >= questions.length || from === to) return questions;
  const reordered = [...questions];
  const [question] = reordered.splice(from, 1);
  reordered.splice(to, 0, question);
  return reordered;
}