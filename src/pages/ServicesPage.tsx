import { GraduationCap, Languages, Baby, Monitor, Award, Briefcase, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const services = [
  {
    icon: GraduationCap,
    title: "الدبلومات وبرامج التأهيل",
    desc: "برامج دبلوم معتمدة ومتكاملة تؤهلك للانضمام إلى سوق العمل بكل ثقة",
    items: ["دبلوم إدارة الموارد البشرية", "دورة إدخال البيانات ومعالجة النصوص", "برامج تأهيل وتدريب معتمدة", "شهادات معترف بها"],
    categoryFilter: "دبلومات",
  },
  {
    icon: Languages,
    title: "برامج اللغة الإنجليزية",
    desc: "دورات متخصصة في اللغة الإنجليزية لجميع المستويات من المبتدئ إلى المتقدم",
    items: ["مستويات متعددة (Level 1-6)", "التحضير لاختبار STEP", "محادثة وتواصل", "تحسين مهارات الكتابة"],
    categoryFilter: "لغة انجليزية",
  },
  {
    icon: Baby,
    title: "برامج الأطفال",
    desc: "برامج تعليمية مصممة خصيصاً للأطفال لتنمية مهاراتهم اللغوية والذهنية",
    items: ["برنامج Beehive للأطفال", "مستويات متعددة للأطفال", "تعليم تفاعلي وممتع", "بيئة تعليمية محفزة"],
    categoryFilter: "برامج أطفال",
  },
  {
    icon: Monitor,
    title: "الحاسب الآلي والتقنية",
    desc: "دورات متخصصة في مجال الحاسب الآلي والتقنيات الحديثة",
    items: ["تحليل البيانات بـ Power BI", "الأمن السيبراني", "إدخال البيانات", "البرامج المكتبية"],
    categoryFilter: "حاسب آلي",
  },
  {
    icon: Briefcase,
    title: "التطوير الإداري والقيادي",
    desc: "برامج متخصصة لتطوير المهارات الإدارية والقيادية للموظفين والمدراء",
    items: ["مهارات القيادة", "إدارة الفرق", "التخطيط الاستراتيجي", "مهارات التواصل"],
    categoryFilter: "إدارية",
  },
  {
    icon: MessageSquare,
    title: "الخدمات الاستشارية",
    desc: "استشارات تدريبية متخصصة للمؤسسات والشركات لتطوير كوادرها البشرية",
    items: ["تحليل الاحتياجات التدريبية", "تصميم البرامج المخصصة", "متابعة وتقييم الأداء", "حلول تدريبية متكاملة"],
    categoryFilter: "شهادات احترافية",
  },
];

const ServicesPage = () => (
  <div className="min-h-screen flex flex-col">
    <TopBar />
    <Navbar />

    <section className="bg-primary py-16">
      <div className="container text-center text-primary-foreground">
        <h1 className="text-3xl md:text-5xl font-bold mb-4">خدماتنا وبرامجنا التدريبية</h1>
        <p className="text-lg opacity-90">نقدم مجموعة متنوعة من البرامج والخدمات التدريبية المعتمدة لتلبية احتياجاتك</p>
      </div>
    </section>

    <div className="container py-16 flex-1">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {services.map((s) => (
          <div key={s.title} className="bg-card rounded-xl p-8 shadow-sm border hover:shadow-md transition-shadow">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-14 h-14 rounded-xl bg-primary-light flex items-center justify-center shrink-0">
                <s.icon className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-card-foreground">{s.title}</h3>
                <p className="text-muted-foreground text-sm mt-1">{s.desc}</p>
              </div>
            </div>
            <h4 className="font-semibold text-sm text-foreground mb-3">ما نقدمه:</h4>
            <ul className="space-y-2 mb-6">
              {s.items.map((item) => (
                <li key={item} className="text-muted-foreground text-sm flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to={`/courses?category=${encodeURIComponent(s.categoryFilter)}`}
              className="inline-block bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-primary-dark transition-colors"
            >
              تصفح الدورات
            </Link>
          </div>
        ))}
      </div>
    </div>

    {/* CTA */}
    <section className="bg-primary py-16">
      <div className="container text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-4">هل تحتاج مساعدة في اختيار البرنامج المناسب؟</h2>
        <p className="text-primary-foreground/80 mb-6">تواصل معنا وسنساعدك في اختيار البرنامج التدريبي الأنسب لأهدافك</p>
        <Link to="/contact" className="inline-block bg-primary-foreground text-primary px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity">
          تواصل معنا
        </Link>
      </div>
    </section>

    <Footer />
  </div>
);

export default ServicesPage;
