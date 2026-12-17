export function isDiplomaCategory(categoryName: unknown): boolean {
  const normalized = String(categoryName ?? "").trim().toLowerCase();
  return normalized === "دبلومات" || normalized === "diploma" || normalized === "diplomas";
}

/** Only a recorded, valid acceptance timestamp permits diploma checkout. */
export function canStartCoursePayment(categoryName: unknown, acceptedAt: unknown): boolean {
  if (!isDiplomaCategory(categoryName)) return true;
  return typeof acceptedAt === "string" && acceptedAt.trim() !== "" && Number.isFinite(Date.parse(acceptedAt));
}
