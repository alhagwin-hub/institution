import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EnrollmentTermsAgreementDialog } from "@/components/EnrollmentTermsDialog";

vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ t: (key: string) => key, dir: "rtl" }) }));
afterEach(cleanup);

it("requires reading the terms and explicit agreement before creating an account", () => {
  const create = vi.fn();
  const { container } = render(<EnrollmentTermsAgreementDialog open onOpenChange={() => {}} onAgree={create} submitLabel="أوافق وأنشئ حسابي" />);
  const submit = screen.getByRole("button", { name: "أوافق وأنشئ حسابي" });
  const checkbox = screen.getByRole("checkbox");
  expect(submit).toBeDisabled();
  expect(checkbox).toBeDisabled();
  const scroll = document.querySelector('div[class*="h-[58vh]"]')!;
  Object.defineProperties(scroll, { scrollHeight: { value: 1000 }, clientHeight: { value: 500 }, scrollTop: { value: 500 } });
  fireEvent.scroll(scroll);
  expect(checkbox).toBeEnabled();
  expect(submit).toBeDisabled();
  fireEvent.click(checkbox);
  fireEvent.click(submit);
  expect(create).toHaveBeenCalledOnce();
});