import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

type PdfPageViewerProps = {
  url: string;
  title: string;
  onReady?: () => void;
  onPageRendered?: (page: number, total: number) => void;
};

/** Render every PDF page in-page; native frames are unreliable on phones. */
const PdfPageViewer = ({ url, title, onReady, onPageRendered }: PdfPageViewerProps) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onReadyRef = useRef(onReady);
  const onPageRenderedRef = useRef(onPageRendered);
  const [pdf, setPdf] = useState<import("pdfjs-dist").PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    onReadyRef.current = onReady;
    onPageRenderedRef.current = onPageRendered;
  }, [onReady, onPageRendered]);

  useEffect(() => {
    let alive = true;
    let document: import("pdfjs-dist").PDFDocumentProxy | undefined;
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    setPdf(null);
    setPage(1);

    const load = async () => {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error("pdf-unavailable");
      const bytes = new Uint8Array(await response.arrayBuffer());
      const pdfjs = await import("pdfjs-dist");
      const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      document = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
      if (!alive) {
        await document.destroy();
        return;
      }
      setPdf(document);
    };

    load().catch(() => {
      if (alive) setError(true);
    }).finally(() => {
      if (alive) setBusy(false);
    });

    return () => {
      alive = false;
      controller.abort();
      void document?.destroy();
    };
  }, [url, attempt]);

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
      return render.promise.then(() => {
        if (alive) {
          onReadyRef.current?.();
          onPageRenderedRef.current?.(page, pdf.numPages);
        }
      });
    }).catch(() => {
      if (alive) setError(true);
    });
    return () => {
      alive = false;
      render?.cancel();
    };
  }, [pdf, page]);

  return (
    <div className="min-w-0 space-y-3" role="region" aria-label={title}>
      {busy && (
        <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-muted">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label={t("enroll.diplomaForm.loading")} />
        </div>
      )}
      {error && (
        <div className="space-y-3 rounded-xl border border-destructive/30 p-4 text-sm text-destructive">
          <p>{t("enroll.diplomaForm.viewError")}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
            <RotateCcw className="h-4 w-4" /> {t("enroll.diplomaForm.retry")}
          </Button>
        </div>
      )}
      {pdf && !error && (
        <>
          <canvas
            ref={canvasRef}
            className="h-auto max-h-[52vh] w-full rounded-xl border border-border object-contain"
            aria-label={`${title} — ${page} / ${pdf.numPages}`}
          />
          <div className="flex items-center justify-center gap-3" dir="ltr">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("enroll.diplomaForm.previousPage")}
              disabled={page === 1}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="text-sm text-muted-foreground">{page} / {pdf.numPages}</span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("enroll.diplomaForm.nextPage")}
              disabled={page === pdf.numPages}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default PdfPageViewer;
