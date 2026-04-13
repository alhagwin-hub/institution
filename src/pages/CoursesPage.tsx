import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock } from "lucide-react";
import { courses, categories } from "@/data/courses";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CourseRegistrationDialog from "@/components/CourseRegistrationDialog";

const CoursesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "الكل";
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);

  const filtered = activeCategory === "الكل"
    ? courses
    : courses.filter((c) => c.category === activeCategory);

  const handleCategory = (cat: string) => {
    setActiveCategory(cat);
    if (cat === "الكل") {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Navbar />

      {/* Header */}
      <section className="bg-primary py-16">
        <div className="container text-center text-primary-foreground">
          <h1 className="text-3xl md:text-5xl font-bold mb-4">الدورات والبرامج التدريبية</h1>
          <p className="text-lg opacity-90">اختر من بين مجموعة متنوعة من الدورات المعتمدة</p>
        </div>
      </section>

      {/* Filters */}
      <div className="container py-8">
        <div className="flex flex-wrap gap-2 mb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategory(cat)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-primary-light hover:text-primary"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="text-muted-foreground text-sm mt-4">عرض {filtered.length} دورة</p>
      </div>

      {/* Grid */}
      <div className="container pb-20 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((c) => (
            <div key={c.id} className="bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow border group">
              <div className="h-44 bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center p-6">
                <span className="text-primary-foreground font-bold text-center leading-relaxed">{c.title}</span>
              </div>
              <div className="p-5">
                <span className="inline-block bg-primary-light text-primary text-xs font-semibold rounded-full px-3 py-1 mb-3">
                  {c.category}
                </span>
                <h3 className="text-base font-bold text-card-foreground mb-2 leading-snug">{c.title}</h3>
                <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{c.description}</p>
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {c.duration}</span>
                  <span className="font-bold text-primary">{c.price}</span>
                </div>
                <button
                  onClick={() => setSelectedCourse(c.title)}
                  className="block w-full text-center bg-primary text-primary-foreground py-2.5 rounded-lg font-semibold hover:bg-primary-dark transition-colors text-sm"
                >
                  سجل الآن
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <CourseRegistrationDialog
        open={!!selectedCourse}
        onOpenChange={(open) => !open && setSelectedCourse(null)}
        courseTitle={selectedCourse || ""}
      />

      <Footer />
    </div>
  );
};

export default CoursesPage;
