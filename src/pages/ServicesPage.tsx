import { GraduationCap, Languages, Baby, Monitor, Award, Briefcase, MessageSquare, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";

const services = [
  { icon: GraduationCap, title: "الدبلومات وبرامج التأهيل", desc: "برامج دبلوم معتمدة ومتكاملة تؤهلك للانضمام إلى سوق العمل بكل ثقة", items: ["دبلوم إدارة الموارد البشرية", "دورة إدخال البيانات ومعالجة النصوص", "برامج تأهيل وتدريب معتمدة", "شهادات معترف بها"], categoryFilter: "دبلومات" },
  { icon: Languages, title: "برامج اللغة الإنجليزية", desc: "دورات متخصصة في اللغة الإنجليزية لجميع المستويات", items: ["مستويات متعددة (Level 1-6)", "التحضير لاختبار STEP", "محادثة وتواصل", "تحسين مهارات الكتابة"], categoryFilter: "لغة انجليزية" },
  { icon: Baby, title: "برامج الأطفال", desc: "برامج تعليمية مصممة خصيصاً للأطفال لتنمية مهاراتهم", items: ["برنامج Beehive للأطفال", "مستويات متعددة للأطفال", "تعليم تفاعلي وممتع", "بيئة تعليمية محفزة"], categoryFilter: "برامج أطفال" },
  { icon: Monitor, title: "الحاسب الآلي والتقنية", desc: "دورات متخصصة في مجال الحاسب الآلي والتقنيات الحديثة", items: ["تحليل البيانات بـ Power BI", "الأمن السيبراني", "إدخال البيانات", "البرامج المكتبية"], categoryFilter: "حاسب آلي" },
  { icon: Briefcase, title: "التطوير الإداري والقيادي", desc: "برامج متخصصة لتطوير المهارات الإدارية والقيادية", items: ["مهارات القيادة", "إدارة الفرق", "التخطيط الاستراتيجي", "مهارات التواصل"], categoryFilter: "إدارية" },
  { icon: MessageSquare, title: "الخدمات الاستشارية", desc: "استشارات تدريبية متخصصة للمؤسسات والشركات", items: ["تحليل الاحتياجات التدريبية", "تصميم البرامج المخصصة", "متابعة وتقييم الأداء", "حلول تدريبية متكاملة"], categoryFilter: "شهادات احترافية" },
];

const ServicesPage = () => (
  <PageTransition>
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Navbar />

      <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
        <div className="text-center">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-5xl font-black text-white mb-3">خدماتنا وبرامجنا التدريبية</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="text-white/70 text-sm">نقدم مجموعة متنوعة من البرامج والخدمات التدريبية المعتمدة</motion.p>
        </div>
      </ShaderHero>

      <div className="container py-16 flex-1">
        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {services.map((s) => (
            <motion.div key={s.title} variants={fadeUp} className="card-modern p-7">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0 shadow-sm">
                  <s.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-card-foreground">{s.title}</h3>
                  <p className="text-muted-foreground text-xs mt-1">{s.desc}</p>
                </div>
              </div>
              <ul className="space-y-2 mb-6">
                {s.items.map((item) => (
                  <li key={item} className="text-muted-foreground text-xs flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full gradient-primary shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link to={`/courses?category=${encodeURIComponent(s.categoryFilter)}`}
                className="inline-flex items-center gap-1 gradient-primary text-white px-5 py-2 rounded-xl font-semibold text-xs hover:opacity-90 transition-opacity">
                تصفح الدورات <ArrowLeft className="w-3 h-3" />
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
        className="gradient-hero py-16 relative overflow-hidden">
        <div className="absolute inset-0 gradient-primary opacity-15" />
        <div className="container text-center relative z-10">
          <h2 className="text-2xl md:text-3xl font-black text-white mb-3">هل تحتاج مساعدة في اختيار البرنامج؟</h2>
          <p className="text-white/60 mb-6 text-sm">تواصل معنا وسنساعدك في اختيار البرنامج التدريبي الأنسب</p>
          <Link to="/contact" className="inline-block bg-white text-foreground px-7 py-3 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg">تواصل معنا</Link>
        </div>
      </motion.section>

      <Footer />
    </div>
  </PageTransition>
);

export default ServicesPage;
