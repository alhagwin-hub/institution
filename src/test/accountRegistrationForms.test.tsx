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
  it("allows continuing after viewing one page of any single form", () => {
    const onRead = vi.fn();
    render(<AccountRegistrationFormsDialog open forms={registrationForms} onOpenChange={() => {}} onRead={onRead} />);
    const next = screen.getByRole("button", { name: "المتابعة إلى الأحكام والشروط" });
    expect(next).toBeDisabled();
    const form = registrationForms[2];
    fireEvent.click(screen.getByRole("button", { name: form.ar }));
    fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الأولى" }));
    expect(next).toBeEnabled();
    fireEvent.click(next);
    expect(onRead).toHaveBeenCalledOnce();
    expect(onRead).toHaveBeenCalledWith([form.id]);
  });

  it("starts a new reading check when the dialog is reopened", () => {
    const props = { forms: registrationForms, onOpenChange: vi.fn(), onRead: vi.fn() };
    const view = render(<AccountRegistrationFormsDialog open {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "عرض الصفحة الأولى" }));
    expect(screen.getByRole("button", { name: "المتابعة إلى الأحكام والشروط" })).toBeEnabled();
    view.rerender(<AccountRegistrationFormsDialog open={false} {...props} />);
    view.rerender(<AccountRegistrationFormsDialog open {...props} />);
    expect(screen.getByRole("button", { name: "المتابعة إلى الأحكام والشروط" })).toBeDisabled();
  });
});