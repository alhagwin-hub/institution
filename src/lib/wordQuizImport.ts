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

const OPTION_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح"];
const PREFIXED_RE = /^\s*(?:س\s*)?[\(\[]?(?:[0-9٠-٩]+|[أابتثجحخدذرزسشصضطظعغفقكلمنهوي]|[a-hA-H])\s*[\)\].\-:ـ]/;

const ownText = (li: Element) =>
  Array.from(li.childNodes)
    .filter((n) => !(n instanceof Element && (n.tagName === "OL" || n.tagName === "UL")))
    .map((n) => n.textContent ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

// Word's automatic numbering ("1." and "أ)" typed by Word, not by hand) is not part of
// the text, so a raw-text read loses it. Rebuild those prefixes from the list structure:
// level-1 items are questions, nested items are options. When Word splits questions and
// options into separate lists, a list of 2+ items right after a question becomes its options.
export function quizHtmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const lines: string[] = [];
  let qNo = 0;
  let last: "question" | "option" | "other" = "other";

  const pushQuestion = (t: string) => {
    qNo += 1;
    lines.push(PREFIXED_RE.test(t) ? t : `${qNo}. ${t}`);
    last = "question";
  };
  const pushOption = (t: string, i: number) => {
    lines.push(PREFIXED_RE.test(t) ? t : `${OPTION_LETTERS[i] ?? String(i + 1)}) ${t}`);
    last = "option";
  };

  const walkList = (list: Element, depth: number) => {
    const items = Array.from(list.children).filter((c) => c.tagName === "LI");
    const asOptions = depth > 0 || (items.length >= 2 && last === "question");
    items.forEach((li, i) => {
      const t = ownText(li);
      if (t) (asOptions ? pushOption(t, i) : pushQuestion(t));
      Array.from(li.children)
        .filter((c) => c.tagName === "OL" || c.tagName === "UL")
        .forEach((sub) => walkList(sub, depth + 1));
    });
  };

  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      const tag = child.tagName;
      if (tag === "OL" || tag === "UL") walkList(child, 0);
      else if (tag === "TABLE" || tag === "TBODY" || tag === "THEAD" || tag === "TR" || tag === "TD" || tag === "TH") walk(child);
      else {
        const t = (child.textContent ?? "").replace(/\s+/g, " ").trim();
        if (!t) continue;
        lines.push(t);
        last = /^\s*(?:س\s*)?[\(\[]?[0-9٠-٩]+\s*[\)\].\-:ـ]/.test(t) ? "question" : PREFIXED_RE.test(t) ? "option" : last === "question" ? "question" : "other";
      }
    }
  };
  walk(doc.body);
  return lines.join("\n");
}

export async function parseQuizWordFile(file: File): Promise<ImportedQuestion[]> {
  const mammoth = await import("mammoth/mammoth.browser");
  const arrayBuffer = await file.arrayBuffer();
  try {
    const { value } = await mammoth.convertToHtml({ arrayBuffer });
    const fromHtml = parseQuizText(quizHtmlToText(value));
    if (fromHtml.length) return fromHtml;
  } catch {
    // fall back to plain text below
  }
  const { value } = await mammoth.extractRawText({ arrayBuffer });
  return parseQuizText(value);
}
