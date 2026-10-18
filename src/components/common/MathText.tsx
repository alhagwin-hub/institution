import { Fragment, type ReactNode, type RefObject, useRef, useState } from "react";
import { Table2 } from "lucide-react";

// Lightweight math markup stored as plain text:
//   fraction  [[2/3]]   → stacked fraction
//   exponent  stored directly as Unicode superscripts (2³)
//   table     consecutive lines starting with "|" → grid
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", x: "ˣ", i: "ⁱ" };
export const toSuperscript = (s: string) => [...s].map((c) => SUP[c] ?? c).join("");

const FRAC = /^\[\[([^\]/]*)\/([^\]]*)\]\]$/;
const renderPieces = (seg: string, key: string): ReactNode[] =>
  seg.split(/(\[\[[^\]/]*\/[^\]]*\]\])/g).map((part, i) => {
    const m = part.match(FRAC);
    if (!m) return <Fragment key={`${key}-${i}`}>{part}</Fragment>;
    return (
      <span key={`${key}-${i}`} className="inline-flex flex-col items-center align-middle mx-0.5 leading-none text-[0.9em]">
        <span className="px-0.5">{m[1]}</span>
        <span className="w-full border-t border-current" />
        <span className="px-0.5">{m[2]}</span>
      </span>
    );
  });

// Math runs (numbers, fractions, operators) are isolated left-to-right so
// "ناتج = [[−3/4]] × [[−2/5]]" keeps its order inside an Arabic line.
const MATH_RUN = /((?:\[\[[^\]]*\]\]|[0-9\u2070-\u209F\u00B2\u00B3\u00B9+\-−±×÷=<>().,%\s])*(?:\[\[[^\]]*\]\]|[0-9])(?:\[\[[^\]]*\]\]|[0-9\u2070-\u209F\u00B2\u00B3\u00B9+\-−±×÷=<>().,%\s])*)/g;
const renderInline = (line: string, key: string): ReactNode[] =>
  line.split(MATH_RUN).map((seg, i) => {
    if (!seg) return null;
    if (i % 2 === 1) {
      // A leading "=" belongs to the Arabic sentence ("ناتج = …"), so keep it outside the LTR run
      const lead = seg.match(/^[\s=]*/)![0], trail = seg.match(/\s*$/)![0];
      return <Fragment key={`${key}-m${i}`}>{lead}<bdi dir="ltr" className="whitespace-nowrap">{renderPieces(seg.slice(lead.length).trimEnd(), `${key}-m${i}`)}</bdi>{trail}</Fragment>;
    }
    return <Fragment key={`${key}-t${i}`}>{renderPieces(seg, `${key}-t${i}`)}</Fragment>;
  });

export const MathText = ({ text, className }: { text?: string | null; className?: string }) => {
  if (!text) return null;
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
        i++;
      }
      i--;
      out.push(
        <table key={`t${i}`} className="my-1 border-collapse text-[0.95em]">
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>{r.map((c, ci) => <td key={ci} className="border border-border px-2 py-1 text-center min-w-[2.5rem]">{renderInline(c, `c${ri}-${ci}`)}</td>)}</tr>
            ))}
          </tbody>
        </table>,
      );
    } else {
      out.push(<span key={`l${i}`} className="block min-h-[1em]">{renderInline(lines[i], `l${i}`)}</span>);
    }
  }
  return <span className={`block ${className ?? ""}`}>{out}</span>;
};

type Field = HTMLTextAreaElement | HTMLInputElement;
const insertAt = (el: Field | null, text: string) => {
  if (!el) return;
  el.focus();
  const s = el.selectionStart ?? el.value.length;
  const e = el.selectionEnd ?? el.value.length;
  const next = el.value.slice(0, s) + text + el.value.slice(e);
  const prototype = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (!setter) return;
  setter.call(el, next);
  el.setSelectionRange(s + text.length, s + text.length);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

// Toolbar of math shapes that inserts into the given field at the cursor.
export const MathToolbar = ({ target, allowTable = true }: { target: RefObject<Field>; allowTable?: boolean }) => {
  const [mode, setMode] = useState<null | "frac" | "pow" | "table">(null);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const btn = "min-w-8 h-8 px-2 rounded-lg border border-border bg-background text-sm font-bold hover:bg-muted";
  const close = () => { setMode(null); setA(""); setB(""); };
  const apply = () => {
    if (mode === "frac" && a && b) insertAt(target.current, `[[${a}/${b}]]`);
    if (mode === "pow" && a && b) insertAt(target.current, `${a}${toSuperscript(b)}`);
    if (mode === "table") {
      const r = Math.min(Math.max(+a || 2, 1), 10), c = Math.min(Math.max(+b || 2, 1), 8);
      const row = "| " + Array(c).fill("  ").join(" | ") + " |";
      const pre = target.current?.value && !target.current.value.endsWith("\n") ? "\n" : "";
      insertAt(target.current, pre + Array(r).fill(row).join("\n") + "\n");
    }
    close();
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1" dir="ltr">
        {["+", "−", "±", "×", "÷", "="].map((s) => (
          <button key={s} type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => insertAt(target.current, ` ${s} `)}>{s}</button>
        ))}
        <button type="button" className={btn} onClick={() => setMode(mode === "frac" ? null : "frac")} title="كسر">
          <span className="inline-flex flex-col items-center leading-none text-[10px]"><span>a</span><span className="w-3 border-t border-current" /><span>b</span></span>
        </button>
        <button type="button" className={btn} onClick={() => setMode(mode === "pow" ? null : "pow")} title="أس">xⁿ</button>
        {allowTable && <button type="button" className={btn} onClick={() => setMode(mode === "table" ? null : "table")} title="جدول"><Table2 className="w-4 h-4 mx-auto" /></button>}
      </div>
      {mode && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] bg-muted/40 rounded-xl p-2">
          <span className="font-bold">{mode === "frac" ? "البسط" : mode === "pow" ? "الأساس" : "الصفوف"}</span>
          <input value={a} onChange={(e) => setA(e.target.value)} className="input-base !w-20 !py-1" dir="ltr" />
          <span className="font-bold">{mode === "frac" ? "المقام" : mode === "pow" ? "الأس" : "الأعمدة"}</span>
          <input value={b} onChange={(e) => setB(e.target.value)} className="input-base !w-20 !py-1" dir="ltr" />
          <button type="button" onClick={apply} className="gradient-primary text-primary-foreground font-bold px-3 py-1 rounded-lg">إدراج</button>
          <button type="button" onClick={close} className="border border-border font-bold px-3 py-1 rounded-lg">إلغاء</button>
          {mode === "table" && <span className="text-muted-foreground w-full">اكتب داخل الخانات بين علامات | بعد الإدراج.</span>}
        </div>
      )}
    </div>
  );
};

// Textarea with the math toolbar above it and a live preview below.
export const MathTextarea = ({ value, onChange, rows = 2, placeholder, className = "input-base" }: {
  value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; className?: string;
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const rich = /\[\[|\||[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/.test(value);
  return (
    <div className="space-y-1.5 flex-1 min-w-0">
      <MathToolbar target={ref} />
      <textarea ref={ref} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} className={className} />
      {rich && <div className="text-sm rounded-xl border border-dashed border-border p-2"><MathText text={value} /></div>}
    </div>
  );
};
