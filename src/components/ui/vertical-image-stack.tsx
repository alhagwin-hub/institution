import { useState, useCallback, useEffect, useRef } from "react";
import { motion, type PanInfo } from "framer-motion";

export type StackImage = { id: string | number; src: string; alt: string };

const defaultImages: StackImage[] = [
  { id: 1, src: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80", alt: "متدربون في دورة تدريبية جماعية بمعهد بناء المستقبل المشرق" },
  { id: 2, src: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=80", alt: "محاضرة تعليمية داخل قاعة المعهد" },
  { id: 3, src: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&w=900&q=80", alt: "خريجو دورات المعهد يحتفلون بشهاداتهم المعتمدة" },
  { id: 4, src: "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=900&q=80", alt: "ورشة عمل تطبيقية ضمن مناهج المعهد التدريبية" },
  { id: 5, src: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80", alt: "تعاون بين المتدربين في مشروع تدريبي بالمعهد" },
];

export function VerticalImageStack({ images = defaultImages }: { images?: StackImage[] }) {
  const list = images.length > 0 ? images : defaultImages;
  const [currentIndex, setCurrentIndex] = useState(0);
  const lastNavigationTime = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigationCooldown = 400;

  const navigate = useCallback(
    (newDirection: number) => {
      const now = Date.now();
      if (now - lastNavigationTime.current < navigationCooldown) return;
      lastNavigationTime.current = now;
      setCurrentIndex((prev) => {
        if (newDirection > 0) return prev === list.length - 1 ? 0 : prev + 1;
        return prev === 0 ? list.length - 1 : prev - 1;
      });
    },
    [list.length]
  );

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 50;
    if (info.offset.y < -threshold) navigate(1);
    else if (info.offset.y > threshold) navigate(-1);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 30) {
        e.preventDefault();
        navigate(e.deltaY > 0 ? 1 : -1);
      }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [navigate]);

  const getCardStyle = (index: number) => {
    const total = list.length;
    let diff = index - currentIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;

    if (diff === 0) return { y: 0, scale: 1, opacity: 1, zIndex: 5, rotateX: 0 };
    if (diff === -1) return { y: -110, scale: 0.85, opacity: 1, zIndex: 4, rotateX: 8 };
    if (diff === -2) return { y: -190, scale: 0.72, opacity: 1, zIndex: 3, rotateX: 14 };
    if (diff === 1) return { y: 110, scale: 0.85, opacity: 1, zIndex: 4, rotateX: -8 };
    if (diff === 2) return { y: 190, scale: 0.72, opacity: 1, zIndex: 3, rotateX: -14 };
    return { y: diff > 0 ? 280 : -280, scale: 0.6, opacity: 0, zIndex: 0, rotateX: diff > 0 ? -18 : 18 };
  };

  const isVisible = (index: number) => {
    const total = list.length;
    let diff = index - currentIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return Math.abs(diff) <= 2;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[420px] md:h-[460px] flex items-center justify-center select-none"
      style={{ perspective: "1200px" }}
    >
      {/* ambient glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
      </div>

      {/* stack */}
      <div className="relative w-[260px] md:w-[300px] h-[340px] md:h-[380px]" style={{ transformStyle: "preserve-3d" }}>
        {list.map((image, index) => {
          if (!isVisible(index)) return null;
          const style = getCardStyle(index);
          const isCurrent = index === currentIndex;

          return (
            <motion.div
              key={image.id}
              className="absolute inset-0 cursor-grab active:cursor-grabbing"
              animate={style}
              transition={{ type: "spring", stiffness: 220, damping: 28 }}
              drag={isCurrent ? "y" : false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              onDragEnd={handleDragEnd}
              style={{ transformStyle: "preserve-3d" }}
            >
              <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-elevated border border-border/40 bg-card">
                <img
                  src={image.src}
                  alt={image.alt}
                  draggable={false}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 ring-1 ring-foreground/5 rounded-3xl pointer-events-none" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* dots */}
      <div className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-10">
        {list.map((_, index) => (
          <button
            key={index}
            onClick={() => index !== currentIndex && setCurrentIndex(index)}
            className={`w-2 rounded-full transition-all duration-300 ${
              index === currentIndex ? "h-6 bg-foreground" : "h-2 bg-foreground/30 hover:bg-foreground/50"
            }`}
            aria-label={`الانتقال للصورة ${index + 1}`}
          />
        ))}
      </div>

      {/* counter */}
      <div className="absolute bottom-2 left-2 md:bottom-4 md:left-4 flex items-end gap-1 text-foreground/80 z-10">
        <span className="text-2xl font-black leading-none">{String(currentIndex + 1).padStart(2, "0")}</span>
        <span className="text-xs text-muted-foreground mb-1">/ {String(list.length).padStart(2, "0")}</span>
      </div>
    </div>
  );
}

export default VerticalImageStack;
