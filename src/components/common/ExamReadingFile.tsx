import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Avoid native document viewers opening a separate tab on phones. */
export default function ExamReadingFile({ url, path }: { url: string; path: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<import("pdfjs-dist").PDFDocumentProxy | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    let document: import("pdfjs-dist").PDFDocumentProxy | undefined;
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    setPdf(null);
    setText(null);
    setPage(1);
    const load = async () => {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error("reading-file-unavailable");
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-") {
        const pdfjs = await import("pdfjs-dist");
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        document = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
        if (alive) setPdf(document);
        else await document.destroy();
      } else if (/\.docx(?:[?#]|$)/i.test(path) || (bytes[0] === 80 && bytes[1] === 75)) {
        const mammoth = await import("mammoth/mammoth.browser");
        const result = await mammoth.extractRawText({ arrayBuffer: buffer });
        if (alive) setText(result.value);
      } else {
        throw new Error("unsupported-reading-file");
      }
    };
    load().catch(() => { if (alive) setError(true); }).finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; controller.abort(); void document?.destroy(); };
  }, [url, path, attempt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdf || !canvas) return;
    let alive = true;
    let render: import("pdfjs-dist").RenderTask | undefined;
    pdf.getPage(page).then((pdfPage) => {
      if (!alive) return;
      const viewport = pdfPage.getViewport({ scale: 1.5 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("canvas-unavailable");
      render = pdfPage.render({ canvasContext: context, viewport });
      return render.promise;
    }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; render?.cancel(); };
  }, [pdf, page]);

  return <div className="space-y-2 min-w-0" role="region" aria-label="مرفق القراءة">
    {busy && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
    {error && <div className="space-y-2 text-sm text-destructive">
      <p>تعذّر عرض الملف داخل الاختبار. يبقى الاختبار مفتوحًا وإجاباتك باقية في هذه الصفحة. الملفات المدعومة: PDF وDOCX.</p>
      <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}><RotateCcw /> إعادة المحاولة</Button>
    </div>}
    {pdf && !error && <>
      <canvas ref={canvasRef} className="w-full h-auto border border-border rounded-md" aria-label={`صفحة ${page} من مرفق القراءة`} />
      <div className="flex items-center justify-center gap-3" dir="ltr">
        <Button type="button" variant="outline" size="icon" aria-label="الصفحة السابقة" disabled={page === 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft /></Button>
        <span className="text-sm text-muted-foreground">{page} / {pdf.numPages}</span>
        <Button type="button" variant="outline" size="icon" aria-label="الصفحة التالية" disabled={page === pdf.numPages} onClick={() => setPage((value) => value + 1)}><ChevronRight /></Button>
      </div>
    </>}
    {text !== null && <div dir="auto" className="whitespace-pre-wrap break-words text-sm leading-7">{text}</div>}
  </div>;
}