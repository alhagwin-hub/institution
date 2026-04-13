import { GraduationCap, Languages, Baby, Monitor, Award, Briefcase, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";

const services = [
  { icon: GraduationCap, title: "الدبلومات وبرامج التأهيل", desc: "برامج دبلوم معتمدة ومتكاملة تؤهلك للانضمام إلى سوق العمل بكل ثقة", items: ["دبلوم إدارة الموارد البشرية", "دورة إدخال البيانات ومعالجة النصوص", "برامج تأهيل وتدريب معتمدة", "شهادات معترف بها"], categoryFilter: "دبلومات" },
  { icon: Languages, title: "برامج اللغة الإنجليزية", desc: "دورات متخصصة في اللغة الإنجليزية لجميع المستويات من المبتدئ إلى المتقدم", items: ["مستويات متعددة (Level 1-6)", "التحضير لاختبار STEP", "محادثة وتواصل", "تحسين مهارات الكتابة"], categoryFilter: "لغة انجليزية" },
  { icon: Baby, title: "برامج الأطفال", desc: "برامج تعليمية مصممة خصيصاً للأطفال لتنمية مهاراتهم اللغوية والذهنية", items: ["برنامج Beehive للأطفال", "مستويات متعددة للأطفال", "تعليم تفاعلي وممتع", "بيئة تعليمية محفزة"], categoryFilter: "برامج أطفال" },
  { icon: Monitor, title: "الحاسب الآلي والتقنية", desc: "دورات متخصصة في مجال الحاسب الآلي والتقنيات الحديثة", items: ["تحليل البيانات بـ Power BI", "الأمن السيبراني", "إدخال البيانات", "البرامج المكتبية"], categoryFilter: "حاسب آلي" },
  { icon: Briefcase, title: "التطوير الإداري والقيادي", desc: "برامج متخصصة لتطوير المهارات الإدارية والقيادية للموظفين والمدراء", items: ["مهارات القيادة", "إدارة الفرق", "التخطيط الاستراتيجي", "مهارات التواصل"], categoryFilter: "إدارية" },
  { icon: MessageSquare, title: "الخدمات الاستشارية", desc: "استشارات تدريبية متخصصة للمؤسسات والشركات لتطوير كوادرها البشرية", items: ["تحليل الاحتياجات التدريبية", "تصميم البرامج المخصصة", "متابعة وتقييم الأداء", "حلول تدريبية متكاملة"], categoryFilter: "شهادات احترافية" },
];

const ServicesPage = () => (
  <PageTransition>
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Navbar />

      <section className="bg-primary py-16">
        <div className="container text-center text-primary-foreground">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-3xl md:text-5xl font-bold mb-4">خدماتنا وبرامجنا التدريبية</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-lg opacity-90">نقدم مجموعة متنوعة من البرامج والخدمات التدريبية المعتمدة لتلبية احتياجاتك</motion.p>
        </div>
      </section>

      <div className="container py-16 flex-1">
        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {services.map((s) => (
            <motion.div key={s.title} variants={fadeUp} className="bg-card rounded-xl p-8 shadow-sm border hover:shadow-md transition-shadow">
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
              <Link to={`/courses?category=${encodeURIComponent(s.categoryFilter)}`}
                className="inline-block bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-primary-dark transition-colors">
                تصفح الدورات
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="bg-primary py-16">
        <div className="container text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-4">هل تحتاج مساعدة في اختيار البرنامج المناسب؟</h2>
          <p className="text-primary-foreground/80 mb-6">تواصل معنا وسنساعدك في اختيار البرنامج التدريبي الأنسب لأهدافك</p>
          <Link to="/contact" className="inline-block bg-primary-foreground text-primary px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity">تواصل معنا</Link>
        </div>
      </motion.section>

      <Footer />
    </div>
  </PageTransition>
);

export default ServicesPage;
