import { Clock, DollarSign } from "lucide-react";

const courses = [
  { title: "دورة أخصائي مايكروسوفت أوفيس (MOS)", category: "شهادات احترافية", duration: "شهر", price: "٢٬٨٣٣ ر.س" },
  { title: "دبلوم إدارة الموارد البشرية", category: "دبلومات", duration: "سنتين ونصف", price: "٢٨٬٩٠٠ ر.س" },
  { title: "التحضير لاختبارات STEP", category: "لغة انجليزية", duration: "3 أشهر", price: "٢٬٥٠٠ ر.س" },
  { title: "إدخال بيانات ومعالجة نصوص", category: "حاسب آلي", duration: "6 أشهر", price: "٢٬٢٩٨ ر.س" },
];

const CoursesSection = () => (
  <section id="courses" className="py-20">
    <div className="container">
      <div className="flex flex-wrap items-end justify-between mb-12 gap-4">
        <div>
          <p className="text-primary font-semibold mb-2">الدورات المميزة</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">أحدث البرامج التدريبية</h2>
        </div>
        <a href="#courses" className="text-primary font-semibold hover:underline text-sm">عرض جميع الدورات ←</a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {courses.map((c) => (
          <div key={c.title} className="bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow group border">
            <div className="h-48 bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg text-center px-4">{c.title}</span>
            </div>
            <div className="p-5">
              <span className="inline-block bg-primary-light text-primary text-xs font-semibold rounded-full px-3 py-1 mb-3">
                {c.category}
              </span>
              <h3 className="text-base font-bold text-card-foreground mb-4 leading-snug">{c.title}</h3>
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {c.duration}</span>
                <span className="font-bold text-primary">{c.price}</span>
              </div>
              <a
                href={`https://wa.me/966559469814?text=مرحباً، أود الاستفسار عن دورة: ${c.title}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center bg-primary text-primary-foreground py-2.5 rounded-lg font-semibold hover:bg-primary-dark transition-colors text-sm"
              >
                سجل الآن
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default CoursesSection;
