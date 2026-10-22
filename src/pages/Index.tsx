import Seo from "@/components/Seo";
import { Link } from "react-router-dom";
import { Award, GraduationCap, Languages, Briefcase, Star, CheckCircle, Quote, User, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { useMemo } from "react";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import { GlassPrismHero } from "@/components/ui/glass-prism-hero";
import InteractiveCoursesSelector from "@/components/ui/interactive-courses-selector";
import { useCategories, useCourses, useSiteSettings } from "@/hooks/useCoursesData";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";


const Index = () => {
  const { t } = useLanguage();
  const services = [
    { icon: GraduationCap, title: t("home.service1.title"), desc: t("home.service1.desc") },
    { icon: Languages, title: t("home.service2.title"), desc: t("home.service2.desc") },
    { icon: Briefcase, title: t("home.service3.title"), desc: t("home.service3.desc") },
  ];
  const { data: courses = [] } = useCourses();
  const { data: categories = [] } = useCategories();
  const { data: settings = {} } = useSiteSettings();
  const { data: publicTestimonials = [] } = useQuery({
    queryKey: ["public-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("public_testimonials")
        .select("id, full_name, comment, rating, course_title")
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data ?? [];
    },
  });
  void courses; void categories;
  const siteName = settings.site_name || "معهد بناء المستقبل المشرق";
  const siteTagline = settings.site_tagline || "استثمر في مستقبلك";
  const accent = useMemo(() => {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    return v ? `hsl(${v})` : "#0891b2";
  }, [settings]);

  return (
  <PageTransition>
      <Seo
        title={"معهد بناء المستقبل المشرق | دورات تدريبية معتمدة بالسعودية"}
        description={"معهد تدريبي معتمد من المؤسسة العامة للتدريب التقني والمهني: دورات إدارية وحاسب آلي ولغة إنجليزية وشهادات احترافية ودبلومات مع تسجيل ودفع إلكتروني."}
        path="/"
        jsonLd={{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"معهد بناء المستقبل المشرق العالي للتدريب","url":"https://bbf.edu.sa/"},{"@type":"Organization","name":"معهد بناء المستقبل المشرق العالي للتدريب","url":"https://bbf.edu.sa/","telephone":"+966559469814","logo":"https://bbf.edu.sa/logo.png","address":{"@type":"PostalAddress","streetAddress":"سعد بن الحارث","addressLocality":"خميس مشيط","postalCode":"62451","addressCountry":"SA"}}]}}
      />
    <div className="min-h-screen">
      <TopBar />
      <Navbar />

      {/* Hero */}
      <GlassPrismHero
        headline={siteName}
        eyebrow={siteTagline}
        description={t("home.hero.description")}
        accent={accent}
        fontFamily="Tajawal, ui-sans-serif, system-ui, sans-serif"
        fontWeight={700}
        scrollHint={{ rotate: "مرّر لتدوير المنشور", back: "مرّر للأعلى" }}
        actions={
          <Link
            to="/courses"
            className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-[15px] font-bold text-background outline-none transition-transform active:scale-[.97] focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("home.hero.button")}
          </Link>
        }
      />

      {/* Services */}
      <section className="py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-primary text-sm font-semibold tracking-wide">{t("home.services.badge")}</span>
            <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">{t("home.services.title")}</h2>
            <p className="text-muted-foreground mt-3 max-w-md mx-auto text-sm">{t("home.services.desc")}</p>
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
            <Link to="/courses" className="text-primary font-semibold text-sm hover:underline inline-flex items-center gap-1">
              {t("home.services.more")} <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Featured courses - interactive selector */}
      <section className="py-20 bg-muted/50">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between mb-10 gap-4">
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <span className="text-primary text-sm font-semibold tracking-wide">{t("home.courses.badge")}</span>
              <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">{t("home.courses.title")}</h2>
              <p className="text-muted-foreground mt-3 max-w-md text-sm">{t("home.courses.desc")}</p>
            </motion.div>
            <Link to="/courses" className="text-primary font-semibold text-sm hover:underline inline-flex items-center gap-1">
              {t("home.courses.viewAll")} <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <InteractiveCoursesSelector limit={5} />
          </motion.div>
        </div>
      </section>

      {/* Why us */}
      <section className="py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-primary text-sm font-semibold">{t("home.whyUs.badge")}</span>
            <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">{t("home.whyUs.title")}</h2>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {[
              { icon: Star, text: t("home.whyUs.feature1") },
              { icon: CheckCircle, text: t("home.whyUs.feature2") },
              { icon: Award, text: t("home.whyUs.feature3") },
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
            <span className="text-primary text-sm font-semibold tracking-wide">{t("home.testimonials.badge")}</span>
            <h2 className="text-3xl md:text-4xl font-black text-foreground mt-2">{t("home.testimonials.title")}</h2>
            <p className="text-muted-foreground mt-3 max-w-md mx-auto text-sm">{t("home.testimonials.desc")}</p>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {(publicTestimonials.length > 0
              ? publicTestimonials.map((pt) => ({ name: pt.full_name, role: pt.course_title || t("home.testimonials.defaultRole"), text: pt.comment, rating: pt.rating }))
              : [
                  { name: t("home.testimonials.name1"), role: t("home.testimonials.role1"), text: t("home.testimonials.text1"), rating: 5 },
                  { name: t("home.testimonials.name2"), role: t("home.testimonials.role2"), text: t("home.testimonials.text2"), rating: 5 },
                  { name: t("home.testimonials.name3"), role: t("home.testimonials.role3"), text: t("home.testimonials.text3"), rating: 5 },
                ]
            ).map((tItem, i) => (
              <motion.div key={i} variants={fadeUp} className="card-modern p-6 relative">
                <Quote className="w-8 h-8 text-primary/15 absolute top-4 left-4" />
                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: tItem.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-accent text-accent" />
                  ))}
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed mb-5">"{tItem.text}"</p>
                <div className="flex items-center gap-3 border-t border-border pt-4">
                  <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-card-foreground">{tItem.name}</p>
                    <p className="text-xs text-muted-foreground">{tItem.role}</p>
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
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">{t("home.cta.title")}</h2>
          <p className="text-white/60 mb-8 max-w-xl mx-auto text-sm">{t("home.cta.desc")}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href={`https://wa.me/966559469814?text=${encodeURIComponent(t("home.cta.whatsappText"))}`} target="_blank" rel="noopener noreferrer"
              className="bg-white text-foreground font-semibold px-7 py-3 rounded-xl hover:opacity-90 transition-opacity shadow-lg">{t("home.cta.register")}</a>
            <Link to="/contact" className="border border-white/30 text-white font-medium px-7 py-3 rounded-xl hover:bg-white/10 transition-colors">{t("home.cta.contact")}</Link>
          </div>
        </div>
      </motion.section>

      <Footer />
    </div>
  </PageTransition>
  );
};

export default Index;
