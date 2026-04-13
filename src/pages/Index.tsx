import { Link } from "react-router-dom";
import { Award, GraduationCap, Languages, Briefcase, Clock } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp, scaleIn } from "@/components/PageTransition";
import heroBg from "@/assets/hero-bg.jpg";
import { courses } from "@/data/courses";

const services = [
  { icon: GraduationCap, title: "الدبلومات وبرامج التأهيل", desc: "برامج دبلوم معتمدة في مختلف التخصصات لتأهيلك لسوق العمل" },
  { icon: Languages, title: "برامج اللغات", desc: "دورات لغة انجليزية لجميع المستويات للكبار والأطفال" },
  { icon: Briefcase, title: "التطوير الإداري", desc: "برامج تطوير المهارات الإدارية والقيادية للموظفين" },
];

const featuredCourses = courses.slice(0, 4);

const Index = () => (
  <PageTransition>
    <div className="min-h-screen">
      <TopBar />
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden">
        <img src={heroBg} alt="معهد بناء المستقبل المشرق" className="absolute inset-0 w-full h-full object-cover" width={1920} height={1080} />
        <div className="absolute inset-0 bg-hero-overlay/85" />
        <div className="relative z-10 text-center text-primary-foreground px-4 py-20 max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/20 rounded-full px-5 py-2 mb-8 text-sm">
            <Award className="w-4 h-4" />
            <span>معتمد من المؤسسة العامة للتدريب التقني والمهني</span>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
            className="text-4xl md:text-6xl font-bold mb-6 leading-tight">معهد بناء المستقبل المشرق</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.6 }}
            className="text-lg md:text-xl opacity-90 mb-10 leading-relaxed">
            نؤهلك بالمهارات اللازمة لمواكبة تطورات سوق العمل وصناعة مستقبل أفضل. دورات احترافية وشهادات معتمدة.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
            className="flex flex-wrap items-center justify-center gap-4 mb-14">
            <Link to="/courses" className="bg-primary-foreground text-primary font-semibold px-8 py-3 rounded-lg hover:opacity-90 transition-opacity">تصفح الدورات</Link>
            <Link to="/contact" className="border-2 border-primary-foreground text-primary-foreground font-semibold px-8 py-3 rounded-lg hover:bg-primary-foreground/10 transition-colors">تواصل معنا</Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
            className="flex items-center justify-center gap-12 pt-8 border-t border-primary-foreground/20">
            <div className="text-center"><p className="text-3xl md:text-4xl font-bold">+1000</p><p className="text-sm opacity-80 mt-1">متدرب</p></div>
            <div className="text-center"><p className="text-3xl md:text-4xl font-bold">+30</p><p className="text-sm opacity-80 mt-1">دورة تدريبية</p></div>
          </motion.div>
        </div>
      </section>

      {/* Services preview */}
      <section className="py-20 bg-muted">
        <div className="container">
          <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-primary font-semibold text-center mb-2">خدماتنا</motion.p>
          <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="text-3xl md:text-4xl font-bold text-center text-foreground mb-12">برامج التدريب والحلول</motion.h2>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {services.map((s) => (
              <motion.div key={s.title} variants={fadeUp} className="bg-card rounded-xl p-8 shadow-sm hover:shadow-md transition-shadow group">
                <div className="w-14 h-14 rounded-xl bg-primary-light flex items-center justify-center mb-5 group-hover:bg-primary transition-colors">
                  <s.icon className="w-7 h-7 text-primary group-hover:text-primary-foreground transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-card-foreground mb-2">{s.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </motion.div>
          <div className="text-center">
            <Link to="/services" className="text-primary font-semibold hover:underline">اكتشف المزيد ←</Link>
          </div>
        </div>
      </section>

      {/* Featured courses */}
      <section className="py-20">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between mb-12 gap-4">
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <p className="text-primary font-semibold mb-2">الدورات المميزة</p>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">أحدث البرامج التدريبية</h2>
            </motion.div>
            <Link to="/courses" className="text-primary font-semibold hover:underline text-sm">عرض جميع الدورات ←</Link>
          </div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredCourses.map((c) => (
              <motion.div key={c.id} variants={scaleIn} className="bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow border">
                <div className="h-44 bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center p-4">
                  <span className="text-primary-foreground font-bold text-center">{c.title}</span>
                </div>
                <div className="p-5">
                  <span className="inline-block bg-primary-light text-primary text-xs font-semibold rounded-full px-3 py-1 mb-3">{c.category}</span>
                  <h3 className="text-base font-bold text-card-foreground mb-4 leading-snug">{c.title}</h3>
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {c.duration}</span>
                    <span className="font-bold text-primary">{c.price}</span>
                  </div>
                  <a href={`https://wa.me/966559469814?text=مرحباً، أود الاستفسار عن دورة: ${c.title}`}
                    target="_blank" rel="noopener noreferrer"
                    className="block w-full text-center bg-primary text-primary-foreground py-2.5 rounded-lg font-semibold hover:bg-primary-dark transition-colors text-sm">سجل الآن</a>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="py-20 bg-primary">
        <div className="container text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">ابدأ رحلتك نحو مستقبل أفضل</h2>
          <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto">سجل الآن واحصل على استشارة مجانية لتحديد البرنامج التدريبي الأنسب لك</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href="https://wa.me/966559469814?text=مرحباً، أود الاستفسار عن البرامج التدريبية" target="_blank" rel="noopener noreferrer"
              className="bg-primary-foreground text-primary font-semibold px-8 py-3 rounded-lg hover:opacity-90 transition-opacity">سجل الآن</a>
            <Link to="/contact" className="border-2 border-primary-foreground text-primary-foreground font-semibold px-8 py-3 rounded-lg hover:bg-primary-foreground/10 transition-colors">تواصل معنا</Link>
          </div>
        </div>
      </motion.section>

      <Footer />
    </div>
  </PageTransition>
);

export default Index;
