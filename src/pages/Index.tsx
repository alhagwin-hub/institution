import { Link } from "react-router-dom";
import { Award, GraduationCap, Languages, Briefcase, Clock, ArrowLeft, Star, CheckCircle, Quote, User } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp, scaleIn } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";
import { useCategories, useCourses, useSiteSettings } from "@/hooks/useCoursesData";

const services = [
  { icon: GraduationCap, title: "الدبلومات وبرامج التأهيل", desc: "برامج دبلوم معتمدة في مختلف التخصصات لتأهيلك لسوق العمل" },
  { icon: Languages, title: "برامج اللغات", desc: "دورات لغة انجليزية لجميع المستويات للكبار والأطفال" },
  { icon: Briefcase, title: "التطوير الإداري", desc: "برامج تطوير المهارات الإدارية والقيادية للموظفين" },
];

const stats = [
  { value: "+1000", label: "متدرب ومتدربة" },
  { value: "+30", label: "دورة تدريبية" },
  { value: "+15", label: "مدرب معتمد" },
];

const Index = () => {
  const { data: courses = [] } = useCourses();
  const { data: categories = [] } = useCategories();
  const { data: settings = {} } = useSiteSettings();
  const featuredCourses = courses.slice(0, 4);
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  const siteName = settings.site_name || "معهد بناء المستقبل المشرق";
  const siteTagline = settings.site_tagline || "استثمر في مستقبلك";

  return (
  <PageTransition>
    <div className="min-h-screen">
      <TopBar />
      <Navbar />

      {/* Hero with animated shader background */}
      <ShaderHero>
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 mb-7 animate-fade-in">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-glow animate-pulse" />
            <span className="text-white/80 text-[11px] font-medium">معتمد من المؤسسة العامة للتدريب التقني والمهني</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-white mb-5 leading-tight tracking-tight animate-fade-in">
            {siteName}
          </h1>
          <p className="text-2xl md:text-4xl font-bold mb-6 leading-tight bg-gradient-to-r from-white via-primary-glow to-white bg-clip-text text-transparent animate-fade-in">
            {siteTagline}
          </p>
          <p className="text-white/70 text-sm md:text-base max-w-xl mx-auto mb-10 leading-relaxed animate-fade-in">
            نؤهلك بالمهارات اللازمة لمواكبة تطورات سوق العمل وصناعة مستقبل أفضل. دورات احترافية وشهادات معتمدة.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-12 animate-fade-in">
            <Link to="/courses" className="gradient-primary text-white font-semibold px-7 py-3 rounded-xl hover:opacity-90 transition-opacity shadow-elevated inline-flex items-center gap-2">
              تصفح الدورات <ArrowLeft className="w-4 h-4" />
            </Link>
            <Link to="/contact" className="border border-white/30 text-white font-medium px-7 py-3 rounded-xl hover:bg-white/10 transition-colors backdrop-blur-sm">
              تواصل معنا
            </Link>
          </div>

          <div className="flex items-center justify-center gap-8 md:gap-14 animate-fade-in">
            {stats.map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-2xl md:text-3xl font-black text-white">{s.value}</p>
                <p className="text-xs text-white/50 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </ShaderHero>

      {/* Services */}
      <section className="py-20 bg-background">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-primary text-sm font-semibold tracking-wide">خدماتنا</span>
            <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">برامج تدريب متكاملة</h2>
            <p className="text-muted-foreground mt-3 max-w-md mx-auto text-sm">نقدم مجموعة متنوعة من البرامج التدريبية المعتمدة لتلبية احتياجاتك</p>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {services.map((s) => (
              <motion.div key={s.title} variants={fadeUp} className="card-modern p-7 group">
                <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center mb-5 group-hover:gradient-primary transition-all duration-300">
                  <s.icon className="w-6 h-6 text-primary group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="text-lg font-bold text-card-foreground mb-2">{s.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </motion.div>
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mt-10">
            <Link to="/services" className="text-primary font-semibold text-sm hover:underline inline-flex items-center gap-1">
              اكتشف المزيد <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Featured courses */}
      <section className="py-20 bg-muted/50">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between mb-12 gap-4">
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <span className="text-primary text-sm font-semibold tracking-wide">الدورات المميزة</span>
              <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">أحدث البرامج التدريبية</h2>
            </motion.div>
            <Link to="/courses" className="text-primary font-semibold text-sm hover:underline inline-flex items-center gap-1">
              عرض الكل <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredCourses.map((c) => (
              <motion.div key={c.id} variants={scaleIn}>
                <Link to={`/courses/${c.id}`} className="card-modern block overflow-hidden group">
                  <div className="h-40 gradient-hero flex items-center justify-center p-5 relative overflow-hidden">
                    <div className="absolute inset-0 gradient-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <span className="relative text-white font-bold text-center text-sm leading-relaxed">{c.title}</span>
                  </div>
                  <div className="p-5">
                    <span className="inline-block bg-primary-light text-primary text-[11px] font-semibold rounded-full px-3 py-1 mb-3">{catNameById.get(c.category_id || "") || ""}</span>
                    <h3 className="text-sm font-bold text-card-foreground mb-3 leading-snug">{c.title}</h3>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {c.duration}</span>
                      <span className="font-bold text-primary text-sm">{c.price}</span>
                    </div>
                    <span className="block w-full text-center gradient-primary text-white py-2.5 rounded-xl font-semibold text-xs opacity-90 group-hover:opacity-100 transition-opacity">
                      عرض التفاصيل
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Why us */}
      <section className="py-20 bg-background">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-primary text-sm font-semibold">لماذا نحن؟</span>
            <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">ما يميزنا</h2>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {[
              { icon: Star, text: "معتمد من المؤسسة العامة للتدريب التقني والمهني" },
              { icon: CheckCircle, text: "مدربون معتمدون ذوو خبرة عالية" },
              { icon: Award, text: "شهادات معترف بها تعزز سيرتك الذاتية" },
            ].map((f, i) => (
              <motion.div key={i} variants={fadeUp} className="flex items-start gap-4 p-5 rounded-2xl bg-muted/50">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                  <f.icon className="w-5 h-5 text-white" />
                </div>
                <p className="text-foreground text-sm font-medium leading-relaxed">{f.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-muted/50">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-primary text-sm font-semibold tracking-wide">آراء المتدربين</span>
            <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">ماذا يقول متدربونا</h2>
            <p className="text-muted-foreground mt-3 max-w-md mx-auto text-sm">تجارب حقيقية من متدربين استفادوا من برامجنا التدريبية</p>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { name: "أحمد العتيبي", role: "دبلوم إدارة الموارد البشرية", text: "تجربة رائعة، المدربون على مستوى عالٍ من الاحترافية والمحتوى التدريبي مميز جداً. حصلت على شهادة معتمدة ساعدتني في الحصول على وظيفة.", rating: 5 },
              { name: "نورة الشمري", role: "دورة اللغة الإنجليزية", text: "تطور مستواي في اللغة الإنجليزية بشكل ملحوظ خلال فترة قصيرة. المنهج متميز والبيئة التعليمية محفزة ومشجعة.", rating: 5 },
              { name: "محمد القحطاني", role: "دبلوم المحاسبة", text: "أنصح الجميع بالتسجيل في معهد بناء المستقبل المشرق. البرامج عملية ومرتبطة بسوق العمل والمدربون يهتمون بكل متدرب.", rating: 5 },
            ].map((t, i) => (
              <motion.div key={i} variants={fadeUp} className="card-modern p-6 relative">
                <Quote className="w-8 h-8 text-primary/15 absolute top-4 left-4" />
                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-accent text-accent" />
                  ))}
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed mb-5">"{t.text}"</p>
                <div className="flex items-center gap-3 border-t border-border pt-4">
                  <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-card-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
        className="py-20 gradient-hero relative overflow-hidden">
        <div className="absolute inset-0 gradient-primary opacity-20" />
        <div className="container text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">ابدأ رحلتك نحو مستقبل أفضل</h2>
          <p className="text-white/60 mb-8 max-w-xl mx-auto text-sm">سجل الآن واحصل على استشارة مجانية لتحديد البرنامج التدريبي الأنسب لك</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href="https://wa.me/966559469814?text=مرحباً، أود الاستفسار عن البرامج التدريبية" target="_blank" rel="noopener noreferrer"
              className="bg-white text-foreground font-semibold px-7 py-3 rounded-xl hover:opacity-90 transition-opacity shadow-lg">سجل الآن</a>
            <Link to="/contact" className="border border-white/30 text-white font-medium px-7 py-3 rounded-xl hover:bg-white/10 transition-colors">تواصل معنا</Link>
          </div>
        </div>
      </motion.section>

      <Footer />
    </div>
  </PageTransition>
  );
};

export default Index;
