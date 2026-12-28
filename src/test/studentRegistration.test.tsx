import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import StudentRegister from "@/pages/StudentRegister";

const { signUp } = vi.hoisted(() => ({ signUp: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signUp } } }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ t: (key: string) => key, lang: "ar" }) }));
vi.mock("@/hooks/useCoursesData", () => ({ useCourses: () => ({ data: [{ id: "course-1", title: "دورة تجريبية" }] }) }));
vi.mock("@/components/TopBar", () => ({ default: () => null }));
vi.mock("@/components/Navbar", () => ({ default: () => null }));
vi.mock("@/components/PageTransition", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/EnrollmentTermsDialog", () => ({
  EnrollmentTermsAgreementDialog: ({ open, onAgree }: { open: boolean; onAgree: () => void }) => open ? <button onClick={onAgree}>أوافق وأنشئ حسابي</button> : null,
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("opens terms directly and creates an account without registration-form metadata after agreement", async () => {
  signUp.mockResolvedValue({ data: { session: null }, error: null });
  render(<MemoryRouter><StudentRegister /></MemoryRouter>);
  const fields = {
    fullNameArPlaceholder: "نادر موسى الحقوي",
    fullNameEnPlaceholder: "Nader Mousa Alhagwi",
    phonePlaceholder: "0550000000",
    emailPlaceholder: "signup-test@example.com",
    passwordPlaceholder: "Test-password-927!",
  };
  for (const [key, value] of Object.entries(fields)) {
    fireEvent.change(screen.getByLabelText(`student.register.${key}`), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "student.register.male" }));
  fireEvent.click(screen.getByRole("button", { name: "student.register.studentMale" }));
  fireEvent.change(screen.getByLabelText("student.register.courseLabel"), { target: { value: "course-1" } });
  fireEvent.click(screen.getByRole("button", { name: "student.register.submit" }));
  expect(signUp).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "أوافق وأنشئ حسابي" }));
  await waitFor(() => expect(signUp).toHaveBeenCalledOnce());
  const metadata = signUp.mock.calls[0][0].options.data;
  expect(metadata.agreed_to_terms).toBe(true);
  expect(metadata).not.toHaveProperty("registration_forms_viewed");
  expect(metadata).not.toHaveProperty("registration_forms_accepted_at");
});