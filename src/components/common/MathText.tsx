import { Fragment, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseMatrix, serializeMatrix, parseTable, serializeTable } from "@/lib/mathMatrix";
import { splitMathRuns } from "@/lib/mathRuns";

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
const renderMathInline = (line: string, key: string): ReactNode[] =>
  splitMathRuns(line).map((seg, i) => {
    if (!seg) return null;
    if (i % 2 === 1) {
      // A leading "=" belongs to the Arabic sentence ("ناتج = …"), so keep it outside the LTR run
      const lead = seg.match(/^[\s=]*/)?.[0] ?? "", trail = seg.match(/\s*$/)?.[0] ?? "";
      const body = seg.slice(lead.length).trimEnd();
      const wrap = body.length > 24 || /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(body);
      return <Fragment key={`${key}-m${i}`}>{lead}<bdi dir="ltr" className={wrap ? "break-words" : "whitespace-nowrap"}>{renderPieces(body, `${key}-m${i}`)}</bdi>{trail}</Fragment>;
    }
    return <Fragment key={`${key}-t${i}`}>{renderPieces(seg, `${key}-t${i}`)}</Fragment>;
  });

// Inline pipe groups like |3|4|2| (or |1 2| for a row) render as matrices too,
// even in the middle of a sentence — not only when the whole line starts with "|".
const PIPE_GROUP = /((?:\|[^|\n]+)+\|)/g;
const pipeToRows = (group: string): string[][] | null => {
  const cells = group.split("|").map((c) => c.trim()).filter(Boolean);
  if (!cells.length) return null;
  if (cells.length === 1 && /\s/.test(cells[0])) return [cells[0].split(/\s+/)];
  return cells.map((c) => [c]);
};

const MatrixView = ({ rows, k }: { rows: string[][]; k: string }) => (
  <bdi key={k} dir="ltr" className="inline-flex items-end align-middle mx-1.5 my-1 max-w-full">
    <span className="inline-flex items-stretch">
      <span aria-hidden className="w-1.5 shrink-0 border-y-2 border-l-2 border-current" /><table className="border-collapse text-center my-1"><tbody>
        {rows.map((row, ri) => <tr key={ri}>{row.map((cell, ci) => <td key={ci} className="px-2 py-0.5 whitespace-nowrap">{renderMathInline(cell, `${k}-${ri}-${ci}`)}</td>)}</tr>)}
      </tbody></table><span aria-hidden className="w-1.5 shrink-0 border-y-2 border-r-2 border-current" />
    </span>
    <sub className="text-[0.7em] leading-none ml-0.5">{rows.length}×{rows[0]?.length}</sub>
  </bdi>
);

const StatTable = ({ rows, k }: { rows: string[][]; k: string }) => (
  <span key={k} className="block my-2 overflow-x-auto">
    <table dir="rtl" className="border-collapse border-2 border-foreground text-center">
      <tbody>
        {rows.map((row, ri) => <tr key={ri}>{row.map((cell, ci) => <td key={ci} className={`border-2 border-foreground px-6 py-1.5 min-w-[5rem] ${ri === 0 ? "font-bold" : ""}`}>{renderMathInline(cell, `${k}-${ri}-${ci}`)}</td>)}</tr>)}
      </tbody>
    </table>
  </span>
);

const renderInline = (line: string, key: string): ReactNode[] =>
  line.split(/(\{\{(?:matrix|table):[^{}\n]*\}\})/g).map((part, i) => {
    const table = parseTable(part);
    if (table) return <StatTable key={`${key}-${i}`} rows={table} k={`${key}-${i}`} />;
    const rows = parseMatrix(part);
    if (rows) return <MatrixView key={`${key}-${i}`} rows={rows} k={`${key}-${i}`} />;
    return (
      <Fragment key={`${key}-${i}`}>
        {part.split(PIPE_GROUP).map((seg, j) => {
          const pipeRows = j % 2 === 1 ? pipeToRows(seg) : null;
          return pipeRows
            ? <MatrixView key={`${key}-${i}-${j}`} rows={pipeRows} k={`${key}-${i}-${j}`} />
            : <Fragment key={`${key}-${i}-${j}`}>{renderMathInline(seg, `${key}-${i}-${j}`)}</Fragment>;
        })}
      </Fragment>
    );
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
        // Grids typed with "|" are shown as matrices: square brackets, no inner lines, dimensions at lower right.
        <span key={`t${i}`} className="block my-1">
          <bdi dir="ltr" className="inline-flex items-end align-middle max-w-full">
            <span className="inline-flex items-stretch">
              <span aria-hidden className="w-1.5 shrink-0 border-y-2 border-l-2 border-current" /><table className="border-collapse text-center text-[0.95em] my-1"><tbody>
                {rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci} className="px-2 py-0.5 whitespace-nowrap">{renderInline(c, `c${ri}-${ci}`)}</td>)}</tr>)}
              </tbody></table><span aria-hidden className="w-1.5 shrink-0 border-y-2 border-r-2 border-current" />
            </span>
            <sub className="text-[0.7em] leading-none ml-0.5">{rows.length}×{Math.max(...rows.map((r) => r.length))}</sub>
          </bdi>
        </span>,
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
  const [mode, setMode] = useState<null | "frac" | "pow" | "table" | "matrix">(null);
  const [matrixRows, setMatrixRows] = useState(2);
  const [matrixColumns, setMatrixColumns] = useState(2);
  const [cells, setCells] = useState<Record<string, string>>({});
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const btn = "min-w-8 h-8 px-2 rounded-lg border border-border bg-background text-sm font-bold hover:bg-muted";
  const close = () => { setMode(null); setA(""); setB(""); };
  const apply = () => {
    if (mode === "frac" && a && b) insertAt(target.current, `[[${a}/${b}]]`);
    if (mode === "pow" && a && b) insertAt(target.current, `${a}${toSuperscript(b)}`);
    if (mode === "matrix") {
      insertAt(target.current, serializeMatrix(Array.from({ length: matrixRows }, (_, r) =>
        Array.from({ length: matrixColumns }, (_, c) => cells[`${r}-${c}`] ?? "0"))));
    }
    if (mode === "table") {
      insertAt(target.current, serializeTable(Array.from({ length: matrixRows }, (_, r) =>
        Array.from({ length: matrixColumns }, (_, c) => cells[`${r}-${c}`] ?? ""))));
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
        {allowTable && <button type="button" className={btn} onClick={() => { setMode(mode === "table" ? null : "table"); setCells({}); }} title="جدول إحصائي" aria-label="جدول إحصائي"><Table2 className="w-4 h-4 mx-auto" /></button>}
        <Button type="button" variant="outline" size="icon" className="h-8 w-8" title="مصفوفة" aria-label="مصفوفة" onClick={() => { setMode(mode === "matrix" ? null : "matrix"); setCells({}); }}>
          <span aria-hidden="true" className="font-bold">[▦]</span>
        </Button>
      </div>
      {(mode === "matrix" || mode === "table") && (
        <div className="space-y-2 rounded-lg bg-muted/40 p-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1">الصفوف<SizeInput label="صفوف المصفوفة" max={10} value={matrixRows} onChange={setMatrixRows} /></label>
            <label className="flex items-center gap-1">الأعمدة<SizeInput label="أعمدة المصفوفة" max={8} value={matrixColumns} onChange={setMatrixColumns} /></label>
          </div>
          {mode === "table" && <p className="text-xs text-muted-foreground">الصف الأول عناوين الأعمدة (مثل: الفئات، التكرار).</p>}
          <div className="overflow-x-auto" dir={mode === "table" ? "rtl" : "ltr"}>
            <table className="border-collapse"><tbody>{Array.from({ length: matrixRows }, (_, r) => <tr key={r}>{Array.from({ length: matrixColumns }, (_, c) => <td key={c} className="p-0.5"><input dir="ltr" aria-label={`عنصر الصف ${r + 1} العمود ${c + 1}`} value={cells[`${r}-${c}`] ?? ""} placeholder={mode === "table" ? (r === 0 ? "عنوان" : "") : "0"} onChange={(e) => setCells((previous) => ({ ...previous, [`${r}-${c}`]: e.target.value.replace(/[{},;\n]/g, "") }))} className="input-base !w-16 !py-1 text-center" /></td>)}</tr>)}</tbody></table>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={apply}>إدراج</Button>
            <Button type="button" size="sm" variant="outline" onClick={close}>إلغاء</Button>
          </div>
        </div>
      )}
      {(mode === "frac" || mode === "pow") && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] bg-muted/40 rounded-xl p-2">
          <span className="font-bold">{mode === "frac" ? "البسط" : mode === "pow" ? "الأساس" : "الصفوف"}</span>
          <input value={a} onChange={(e) => setA(e.target.value)} className="input-base !w-20 !py-1" dir="ltr" />
          <span className="font-bold">{mode === "frac" ? "المقام" : mode === "pow" ? "الأس" : "الأعمدة"}</span>
          <input value={b} onChange={(e) => setB(e.target.value)} className="input-base !w-20 !py-1" dir="ltr" />
          <button type="button" onClick={apply} className="gradient-primary text-primary-foreground font-bold px-3 py-1 rounded-lg">إدراج</button>
          <button type="button" onClick={close} className="border border-border font-bold px-3 py-1 rounded-lg">إلغاء</button>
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
  const rich = /\[\[|\{\{(?:matrix|table):|\||[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/.test(value);
  return (
    <div className="space-y-1.5 flex-1 min-w-0">
      <MathToolbar target={ref} />
      <textarea dir="auto" ref={ref} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} className={className} />
      {rich && <div className="text-sm rounded-xl border border-dashed border-border p-2"><MathText text={value} /></div>}
    </div>
  );
};

/** Small 1..max number box that lets the user clear it and type a new value without snapping back. */
function SizeInput({ label, max, value, onChange }: { label: string; max: number; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText((t) => (t === "" ? t : String(value))); }, [value]);
  return (
    <input
      aria-label={label} type="number" min={1} max={max} step={1} inputMode="numeric" value={text}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        const n = Math.trunc(Number(raw));
        if (raw !== "" && n >= 1) onChange(Math.min(max, n));
      }}
      onBlur={() => setText(String(value))}
      className="input-base !w-16 !py-1"
    />
  );
}
