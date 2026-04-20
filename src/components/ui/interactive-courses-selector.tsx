import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Languages, Baby, Monitor, Award, Briefcase, BookOpen, Clock, ArrowLeft, Loader2 } from "lucide-react";
import { useCourses, useCategories, useHomeSelectorItems } from "@/hooks/useCoursesData";

const iconForCategory = (name: string) => {
  if (!name) return BookOpen;
  if (name.includes("دبلوم")) return GraduationCap;
  if (name.includes("لغة") || name.includes("English")) return Languages;
  if (name.includes("أطفال")) return Baby;
  if (name.includes("حاسب") || name.includes("تقني")) return Monitor;
  if (name.includes("شهاد")) return Award;
  if (name.includes("إدار")) return Briefcase;
  return BookOpen;
};

const fallbackImages = [
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80",
];

const InteractiveCoursesSelector: React.FC<{ limit?: number }> = ({ limit = 5 }) => {
  const { data: courses = [], isLoading } = useCourses();
  const { data: categories = [] } = useCategories();
  const { data: selectorItems = [] } = useHomeSelectorItems();
  const [activeIndex, setActiveIndex] = useState(0);
  const [animated, setAnimated] = useState<number[]>([]);

  const catNameById = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const items = useMemo(() => {
    const configured = selectorItems
      .map((it, i) => {
        const c = courseById.get(it.course_id || "");
        if (!c) return null;
        const catName = catNameById.get(c.category_id || "") || "";
        return {
          id: c.id,
          title: c.title,
          description: c.description || catName || "برنامج تدريبي معتمد",
          image: it.custom_image_url || c.image_url || fallbackImages[i % fallbackImages.length],
          Icon: iconForCategory(catName),
          category: catName,
          duration: c.duration,
          price: c.price,
        };
      })
      .filter(Boolean) as Array<{
        id: string; title: string; description: string; image: string;
        Icon: typeof BookOpen; category: string; duration: string | null; price: string | null;
      }>;

    if (configured.length > 0) return configured;

    return courses.slice(0, limit).map((c, i) => {
      const catName = catNameById.get(c.category_id || "") || "";
      return {
        id: c.id,
        title: c.title,
        description: c.description || catName || "برنامج تدريبي معتمد",
        image: c.image_url || fallbackImages[i % fallbackImages.length],
        Icon: iconForCategory(catName),
        category: catName,
        duration: c.duration,
        price: c.price,
      };
    });
  }, [courses, catNameById, courseById, selectorItems, limit]);

  useEffect(() => {
    setAnimated([]);
    const timers: ReturnType<typeof setTimeout>[] = [];
    items.forEach((_, i) => {
      timers.push(setTimeout(() => setAnimated((p) => [...p, i]), 150 * i));
    });
    return () => timers.forEach(clearTimeout);
  }, [items.length]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (items.length === 0) {
    return <p className="text-center text-muted-foreground py-12 text-sm">لا توجد دورات متاحة حالياً</p>;
  }

  const active = items[activeIndex];

  return (
    <div className="w-full">
      <div className="flex flex-col lg:flex-row w-full h-[420px] md:h-[460px] gap-2 md:gap-3">
        {items.map((item, index) => {
          const isActive = index === activeIndex;
          const isAnimated = animated.includes(index);
          return (
            <div
              key={item.id}
              onClick={() => setActiveIndex(index)}
              className={`
                relative cursor-pointer overflow-hidden transition-all duration-700 ease-out
                ${isActive ? "flex-[5] md:flex-[6]" : "flex-1"}
                ${isAnimated ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"}
                min-h-[60px]
                shadow-elegant
              `}
              style={{
                backgroundImage: `url(${item.image})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              {/* dark overlay */}
              <div className={`absolute inset-0 transition-opacity duration-500 ${isActive ? "bg-gradient-to-t from-[hsl(220,40%,8%)]/95 via-[hsl(220,40%,8%)]/40 to-transparent" : "bg-[hsl(220,40%,8%)]/55"}`} />
              {/* primary glow on active */}
              {isActive && (
                <div className="absolute inset-0 gradient-primary opacity-15 mix-blend-overlay" />
              )}

              {/* collapsed label */}
              {!isActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 text-center">
                  <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
                    <item.Icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="hidden md:block text-white font-bold text-xs writing-mode-vertical leading-tight max-h-[180px] overflow-hidden text-ellipsis"
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>
                    {item.title}
                  </span>
                  <span className="md:hidden text-white font-bold text-xs leading-tight">
                    {item.title}
                  </span>
                </div>
              )}

              {/* expanded content */}
              {isActive && (
                <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-7">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center shadow-elevated">
                      <item.Icon className="w-5 h-5 text-white" />
                    </div>
                    {item.category && (
                      <span className="bg-white/15 backdrop-blur-md text-white text-[11px] font-semibold rounded-full px-3 py-1 border border-white/20">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <h3 className="text-white font-black text-lg md:text-2xl leading-tight mb-2 drop-shadow-lg">
                    {item.title}
                  </h3>
                  <p className="text-white/80 text-xs md:text-sm leading-relaxed mb-4 max-w-xl line-clamp-2">
                    {item.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mb-5">
                    {item.duration && (
                      <span className="flex items-center gap-1.5 text-white/85 text-xs bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/15">
                        <Clock className="w-3.5 h-3.5" /> {item.duration}
                      </span>
                    )}
                    {item.price && (
                      <span className="text-white font-bold text-sm bg-primary/90 px-3 py-1.5 rounded-lg shadow-sm">
                        {item.price}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/courses/${item.id}`}
                    className="inline-flex items-center justify-center gap-1.5 bg-white text-foreground font-semibold text-xs md:text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity shadow-lg w-fit"
                  >
                    عرض التفاصيل <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InteractiveCoursesSelector;
