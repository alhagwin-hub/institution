// Normalizes math text pasted from Word (Cambria Math italic letters, invisible
// math operators, odd spaces) into plain characters the site renders correctly.
export const normalizeMathText = (s: string) =>
  s
    .replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize("NFKC"))
    .replace(/[\u2061-\u2064\u200B\uFEFF]/g, "")
    .replace(/[\u2000-\u200A\u202F\u205F]/g, " ")
    .replace(/\u2062/g, "×");

export const installMathPaste = () => {
  document.addEventListener(
    "paste",
    (e) => {
      const el = e.target as HTMLElement | null;
      if (!el || !(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && /^(text|search|)$/.test(el.type)))) return;
      const raw = e.clipboardData?.getData("text/plain");
      if (!raw) return;
      const clean = normalizeMathText(raw);
      e.preventDefault();
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      el.setRangeText(clean, start, end, "end");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    true,
  );
};
