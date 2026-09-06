import Seo from "@/components/Seo";
import { useSearchParams, Link } from "react-router-dom";
import { Clock, ArrowLeft, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";
import { useCategories, useCourses } from "@/hooks/useCoursesData";
import { useLanguage } from "@/contexts/LanguageContext";

const CoursesPage = () => {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") || "الكل";

  const { data: categories = [], isLoading: catLoading } = useCategories();
  const { data: courses = [], isLoading: coursesLoading } = useCourses();

  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  const allCategories = ["الكل", ...categories.map((c) => c.name)];

  const filtered =
    activeCategory === "الكل"
      ? courses
      : courses.filter((c) => catNameById.get(c.category_id || "") === activeCategory);

  const handleCategory = (cat: string) => {
    if (cat === "الكل") setSearchParams({});
    else setSearchParams({ category: cat });
  };

  return (
    <PageTransition>
      <Seo
        title={"الدورات التدريبية | معهد بناء المستقبل المشرق"}
        description={"تصفح جميع الدورات التدريبية المعتمدة: إدارية، حاسب آلي، لغة إنجليزية، برامج أطفال، شهادات احترافية ودبلومات مع الأسعار ومواعيد التسجيل."}
        path="/courses"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "الدورات التدريبية",
          url: "https://bbf.edu.sa/courses",
          isPartOf: { "@type": "WebSite", name: "معهد بناء المستقبل المشرق العالي للتدريب", url: "https://bbf.edu.sa" },
        }}
      />
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />

        <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
          <div className="text-center">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl md:text-5xl font-black text-white mb-3"
            >
              {t("courses.pageTitle")}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-white/70 text-sm"
            >
              {t("courses.pageSubtitle")}
            </motion.p>
          </div>
        </ShaderHero>

        <div className="container py-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-wrap gap-2 mb-2"
          >
            {allCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                  activeCategory === cat
                    ? "gradient-primary text-white shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-primary-light hover:text-primary"
                }`}
              >
                {cat === "الكل" ? t("courses.all") : cat}
              </button>
            ))}
          </motion.div>
          <p className="text-muted-foreground text-xs mt-4">{t("courses.showingCount").replace("{count}", String(filtered.length))}</p>
        </div>

        <div className="container pb-20 flex-1">
          {coursesLoading || catLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="show"
              key={activeCategory}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {filtered.map((c) => {
                const catName = catNameById.get(c.category_id || "") || "";
                return (
                  <motion.div key={c.id} variants={fadeUp}>
                    <Link to={`/courses/${c.id}`} className="card-modern block overflow-hidden group">
                      <div className="h-40 gradient-hero flex items-center justify-center p-5 relative overflow-hidden">
                        {c.image_url ? (
                          <img
                            src={c.image_url}
                            alt={c.title}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute inset-0 gradient-primary opacity-0 group-hover:opacity-80 transition-opacity duration-500" />
                        <span className="relative text-white font-bold text-center text-sm leading-relaxed">
                          {c.title}
                        </span>
                      </div>
                      <div className="p-5">
                        {catName && (
                          <span className="inline-block bg-primary-light text-primary text-[11px] font-semibold rounded-full px-3 py-1 mb-3">
                            {catName}
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-card-foreground mb-2 leading-snug">
                          {c.title}
                        </h3>
                        <p className="text-muted-foreground text-xs mb-4 line-clamp-2">
                          {c.description}
                        </p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {c.duration}
                          </span>
                          <span className="font-bold text-primary text-sm">{c.price}</span>
                        </div>
                        <span className="flex items-center justify-center gap-1 w-full gradient-primary text-white py-2.5 rounded-xl font-semibold text-xs">
                          {t("courses.viewDetails")} <ArrowLeft className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
              {filtered.length === 0 && (
                <p className="md:col-span-3 text-center text-muted-foreground py-10">
                  {t("courses.emptyCategory")}
                </p>
              )}
            </motion.div>
          )}
        </div>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default CoursesPage;
