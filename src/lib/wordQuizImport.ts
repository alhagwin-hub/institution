// Parses quiz questions written in a fixed plain-text template (from a Word file).
// Template:
//   1. نص السؤال
//   أ) خيار
//   ب) خيار صحيح *
// A "*" marks the correct option. "صح/خطأ" options become true/false.
// A line "الإجابة: ..." after a question without options makes it short-answer; otherwise essay.

export type ImportedQuestion = {
  question: string;
  question_type: "mcq" | "true_false" | "short_answer" | "essay";
  options: string[];
  correct_index: number;
  correct_text: string;
};

const Q_RE = /^\s*(?:س\s*)?[\(\[]?([0-9٠-٩]+)\s*[\)\].\-:ـ]\s*(.+)$/;
const OPT_RE = /^\s*[\(\[]?([أابتثجحخدذرزسشصضطظعغفقكلمنهوي]|[a-hA-H])\s*[\)\].\-]\s*(.+)$/;
const ANS_RE = /^\s*(?:الإجابة|الاجابة|الجواب|Answer)\s*[:：]\s*(.+)$/i;
const MARK_RE = /\s*[\*✓✔]\s*$/;
const TRUE_WORDS = ["صح", "صحيح", "true"];
const FALSE_WORDS = ["خطأ", "خطا", "false"];

export function parseQuizText(text: string): ImportedQuestion[] {
  const out: ImportedQuestion[] = [];
  let cur: { q: string; opts: string[]; correct: number; answer: string } | null = null;

  const flush = () => {
    if (!cur || !cur.q.trim()) return;
    const q = cur.q.trim();
    if (cur.opts.length >= 2) {
      const norm = cur.opts.map((o) => o.trim().toLowerCase());
      const isTF = norm.length === 2 && TRUE_WORDS.includes(norm[0]) && FALSE_WORDS.includes(norm[1]);
      out.push({
        question: q,
        question_type: isTF ? "true_false" : "mcq",
        options: isTF ? ["", "", "", ""] : cur.opts,
        correct_index: Math.max(0, cur.correct),
        correct_text: "",
      });
    } else {
      out.push({
        question: q,
        question_type: cur.answer ? "short_answer" : "essay",
        options: ["", "", "", ""],
        correct_index: 0,
        correct_text: cur.answer,
      });
    }
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const ans = line.match(ANS_RE);
    if (ans && cur) { cur.answer = ans[1].trim(); continue; }
    const opt = cur ? line.match(OPT_RE) : null;
    if (opt && cur) {
      let t = opt[2];
      if (MARK_RE.test(t)) { cur.correct = cur.opts.length; t = t.replace(MARK_RE, ""); }
      cur.opts.push(t.trim());
      continue;
    }
    const qm = line.match(Q_RE);
    if (qm) { flush(); cur = { q: qm[2], opts: [], correct: -1, answer: "" }; continue; }
    if (cur) {
      if (cur.opts.length) cur.opts[cur.opts.length - 1] += " " + line;
      else cur.q += "\n" + line;
    }
  }
  flush();
  return out;
}

export async function parseQuizWordFile(file: File): Promise<ImportedQuestion[]> {
  const mammoth = await import("mammoth/mammoth.browser");
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return parseQuizText(value);
}
