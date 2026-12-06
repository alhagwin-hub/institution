import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StudentQuizzes from "@/components/student/StudentQuizzes";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/lib/taskMedia", () => ({ getTaskMediaUrl: async () => "/reading.docx" }));
vi.mock("mammoth/mammoth.browser", () => ({ extractRawText: async () => ({ value: "Reading passage content" }) }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({ isLoading: false, data:
    queryKey[0] === "student-quizzes" ? [{ id: "quiz", title: "Reading exam" }] :
    queryKey[0] === "student-quiz-questions" ? [
      { id: "passage", question: "Read the passage", question_type: "passage", options: [], media_url: "reading.docx", media_kind: "file" },
      { id: "essay", question: "Explain", question_type: "essay", options: [] },
    ] : [],
  }),
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("Reading within the exam", () => {
  it("keeps the student's answer and exam open while adjusting text size", () => {
    render(<StudentQuizzes userId="student" />);
    fireEvent.click(screen.getByText("ابدأ"));
    const answer = screen.getByPlaceholderText("اكتبي إجابتك المقالية");
    fireEvent.change(answer, { target: { value: "إجابتي محفوظة" } });
    fireEvent.click(screen.getByRole("button", { name: "تكبير نص الأسئلة" }));
    fireEvent.click(screen.getByRole("button", { name: "تصغير نص الأسئلة" }));
    fireEvent.click(screen.getByRole("button", { name: "إعادة حجم النص الافتراضي" }));
    expect(answer).toHaveValue("إجابتي محفوظة");
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("opens and closes the passage without departing, recording a violation or losing an answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array([80, 75]).buffer }));
    const open = vi.spyOn(window, "open");
    render(<StudentQuizzes userId="student" />);
    fireEvent.click(screen.getByText("ابدأ"));
    const answer = screen.getByPlaceholderText("اكتبي إجابتك المقالية");
    fireEvent.change(answer, { target: { value: "My answer" } });
    fireEvent.click(await screen.findByRole("button", { name: "فتح المرفق" }));
    expect(await screen.findByText("Reading passage content")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "إغلاق المرفق" }));
    expect(answer).toHaveValue("My answer");
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(open).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it("retains the exam and answer when the passage fails to load", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    render(<StudentQuizzes userId="student" />);
    fireEvent.click(screen.getByText("ابدأ"));
    const answer = screen.getByPlaceholderText("اكتبي إجابتك المقالية");
    fireEvent.change(answer, { target: { value: "Keep this answer" } });
    fireEvent.click(await screen.findByRole("button", { name: "فتح المرفق" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "إعادة المحاولة" })).toBeVisible());
    expect(answer).toHaveValue("Keep this answer");
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(rpc).not.toHaveBeenCalled();
  });
});