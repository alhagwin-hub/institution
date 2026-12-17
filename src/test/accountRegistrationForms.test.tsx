import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import AccountRegistrationFormsDialog from "@/components/AccountRegistrationFormsDialog";
import { registrationForms } from "@/lib/registrationForms";

vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ lang: "ar", dir: "rtl" }) }));
vi.mock("@/components/common/PdfPageViewer", () => ({
  default: ({ onPageRendered }: { onPageRendered: (page: number, total: number) => void }) => (
    <div>
      <button onClick={() => onPageRendered(1, 2)}>عرض الصفحة الأولى</button>
      <button onClick={() => onPageRendered(2, 2)}>عرض الصفحة الثانية</button>
    </div>
  ),
}));
afterEach(cleanup);

describe("account registration form reading", () => {
  it("requires all pages of all five forms before continuing", () => {
    const onRead = vi.fn();
    render(<AccountRegistrationFormsDialog open forms={registrationForms} onOpenChange={() => {}} onRead={onRead} />);
    const next = screen.getByRole("button", { name: "المتابعة إلى الأحكام والشروط" });
    expect(next).toBeDisabled();
    for (const form of registrationForms) {
      fireEvent.click(screen.getByRole("button", { name: form.ar }));
      fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الأولى" }));
      // Viewing the same page twice must not count as two pages.
      fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الأولى" }));
      expect(next).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الثانية" }));
    }
    expect(next).toBeEnabled();
    fireEvent.click(next);
    expect(onRead).toHaveBeenCalledOnce();
  });

  it("starts a new reading check when the dialog is reopened", () => {
    const props = { forms: registrationForms, onOpenChange: vi.fn(), onRead: vi.fn() };
    const view = render(<AccountRegistrationFormsDialog open {...props} />);
    for (const form of registrationForms) {
      fireEvent.click(screen.getByRole("button", { name: form.ar }));
      fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الأولى" }));
      fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الثانية" }));
    }
    view.rerender(<AccountRegistrationFormsDialog open={false} {...props} />);
    view.rerender(<AccountRegistrationFormsDialog open {...props} />);
    expect(screen.getByRole("button", { name: "المتابعة إلى الأحكام والشروط" })).toBeDisabled();
  });
});