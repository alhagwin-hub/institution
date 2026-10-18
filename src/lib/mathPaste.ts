import { serializeMatrix } from "./mathMatrix";

// Normalizes math text pasted from Word (Cambria Math italic letters, invisible
// math operators, odd spaces) into plain characters the site renders correctly.
export const normalizeMathText = (s: string) =>
  convertLinearMatrices(
    s
      .replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize("NFKC"))
      .replace(/[\u2061-\u2064\u200B\uFEFF]/g, "")
      .replace(/[\u2000-\u200A\u202F\u205F]/g, " "),
  );

const clean = (c: string) => c.replace(/[{},;\n]/g, "").trim();

// Word "linear format" matrices: [■(1&2@3&4)] → matrix token.
export const convertLinearMatrices = (s: string) =>
  s.replace(/[[(|]?\s*■\(([^()]*)\)\s*[\])|]?/g, (_, body: string) => {
    const rows = body.split("@").map((r) => r.split("&").map(clean));
    const cols = Math.max(...rows.map((r) => r.length));
    return serializeMatrix(rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? "0")));
  });

const tableToMatrix = (t: Element) => {
  const tag = t.tagName.toLowerCase();
  // Word OMML matrix: <m:m> rows <m:mr>, cells <m:e>; MathML: mtable/mtr/mtd; HTML: table/tr/td
  const rowTag = tag === "table" ? "tr" : tag === "m:m" ? "m\\:mr" : "mtr";
  const cellTag = tag === "table" ? "td,th" : tag === "m:m" ? "m\\:e" : "mtd";
  const rows = Array.from(t.querySelectorAll(rowTag)).map((r) =>
    Array.from(r.querySelectorAll(cellTag)).map((c) => clean(normalizeMathText(c.textContent || ""))),
  ).filter((r) => r.length);
  if (!rows.length) return "";
  const cols = Math.max(...rows.map((r) => r.length));
  return serializeMatrix(rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] || "0")));
};

// Word HTML clipboard: tables / MathML mtable / OMML m:m become matrix tokens, other text kept.
export const htmlToMathText = (html: string): string | null => {
  if (!/<(m:)?(mtable|table|m)\b/i.test(html)) return null;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("mtable, table, m\\:mtable, m\\:m").forEach((t) => {
    if (t.parentElement?.closest("mtable, table, m\\:mtable, m\\:m")) return;
    t.replaceWith(doc.createTextNode(` ${tableToMatrix(t)} `));
  });
  doc.querySelectorAll("p, div, br, li").forEach((n) => n.after(doc.createTextNode("\n")));
  return (doc.body.textContent || "").replace(/[ \t]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
};

export const installMathPaste = () => {
  document.addEventListener(
    "paste",
    (e) => {
      const el = e.target as HTMLElement | null;
      if (!el || !(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && /^(text|search|)$/.test(el.type)))) return;
      const html = e.clipboardData?.getData("text/html") || "";
      const raw = e.clipboardData?.getData("text/plain") || "";
      const fromHtml = html ? htmlToMathText(html) : null;
      const text = fromHtml ?? normalizeMathText(raw);
      if (!text) return;
      e.preventDefault();
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const next = el.value.slice(0, start) + text + el.value.slice(end);
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, next);
      el.setSelectionRange(start + text.length, start + text.length);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    true,
  );
};
