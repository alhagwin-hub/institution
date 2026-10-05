import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Turntable video that behaves like a 3D model: auto-rotates, and the user
 * can drag (mouse/touch) to spin it either direction.
 */
export default function SpinVideoModel({ src, webmSrc, className }: { src: string; webmSrc?: string; className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const drag = useRef<{ x: number; t: number } | null>(null);
  const idleUntil = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // Load the whole clip into memory so every frame is instantly seekable.
  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    const probe = document.createElement("video");
    const pick = probe.canPlayType("video/mp4; codecs=avc1.42E01E") ? src : webmSrc ?? src;
    fetch(pick)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => {
        if (cancelled) return;
        url = URL.createObjectURL(b);
        setBlobUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, webmSrc]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let raf = 0;
    let last = performance.now();
    const SPEED = 0.35; // seconds of video per real second
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!drag.current && now > idleUntil.current && v.duration) {
        v.currentTime = (v.currentTime + dt * SPEED) % v.duration;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onDown = (e: React.PointerEvent) => {
    const v = videoRef.current;
    if (!v) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, t: v.currentTime };
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const v = videoRef.current;
    if (!drag.current || !v?.duration) return;
    const w = (e.currentTarget as HTMLElement).clientWidth || 1;
    const delta = ((e.clientX - drag.current.x) / w) * v.duration;
    const d = v.duration;
    v.currentTime = (((drag.current.t - delta) % d) + d) % d;
  };
  const onUp = () => {
    drag.current = null;
    idleUntil.current = performance.now() + 2500;
    setDragging(false);
  };

  return (
    <div
      className={cn("relative select-none touch-pan-y", dragging ? "cursor-grabbing" : "cursor-grab", className)}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <video
        ref={videoRef}
        muted
        playsInline
        preload="auto"
        className="w-full h-full object-contain pointer-events-none"
        src={blobUrl ?? undefined}
      />
    </div>
  );
}
