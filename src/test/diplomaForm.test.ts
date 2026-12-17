import { describe, expect, it } from "vitest";
import { canStartCoursePayment, isDiplomaCategory } from "../../supabase/functions/_shared/diplomaForm";

describe("diploma registration form consent", () => {
  it("recognizes the diploma category used by the catalog", () => {
    expect(isDiplomaCategory("دبلومات")).toBe(true);
    expect(isDiplomaCategory("لغة انجليزية")).toBe(false);
  });

  it("blocks diploma payment until the form acceptance is recorded", () => {
    expect(canStartCoursePayment("دبلومات", null)).toBe(false);
    expect(canStartCoursePayment("دبلومات", "not-a-date")).toBe(false);
    expect(canStartCoursePayment("دبلومات", "2026-12-17T13:42:00.000Z")).toBe(true);
  });

  it("does not require diploma consent for other course categories", () => {
    expect(canStartCoursePayment("لغة انجليزية", null)).toBe(true);
  });
});
