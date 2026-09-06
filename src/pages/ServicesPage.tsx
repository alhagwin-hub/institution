import Seo from "@/components/Seo";
import { GraduationCap, Languages, Baby, Monitor, Award, Briefcase, MessageSquare, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";
import { useLanguage } from "@/contexts/LanguageContext";

const ServicesPage = () => {
  const { t } = useLanguage();

  const services = [
    { icon: GraduationCap, title: t("services.s1.title"), desc: t("services.s1.desc"), items: [t("services.s1.item1"), t("services.s1.item2"), t("services.s1.item3"), t("services.s1.item4")], categoryFilter: "دبلومات" },
    { icon: Languages, title: t("services.s2.title"), desc: t("services.s2.desc"), items: [t("services.s2.item1"), t("services.s2.item2"), t("services.s2.item3"), t("services.s2.item4")], categoryFilter: "لغة انجليزية" },
    { icon: Baby, title: t("services.s3.title"), desc: t("services.s3.desc"), items: [t("services.s3.item1"), t("services.s3.item2"), t("services.s3.item3"), t("services.s3.item4")], categoryFilter: "برامج أطفال" },
    { icon: Monitor, title: t("services.s4.title"), desc: t("services.s4.desc"), items: [t("services.s4.item1"), t("services.s4.item2"), t("services.s4.item3"), t("services.s4.item4")], categoryFilter: "حاسب آلي" },
    { icon: Briefcase, title: t("services.s5.title"), desc: t("services.s5.desc"), items: [t("services.s5.item1"), t("services.s5.item2"), t("services.s5.item3"), t("services.s5.item4")], categoryFilter: "إدارية" },
    { icon: MessageSquare, title: t("services.s6.title"), desc: t("services.s6.desc"), items: [t("services.s6.item1"), t("services.s6.item2"), t("services.s6.item3"), t("services.s6.item4")], categoryFilter: "شهادات احترافية" },
  ];

  return (
    <PageTransition>
      <Seo
        title={"خدمات التدريب والاستشارات | معهد بناء المستقبل المشرق"}
        description={"خدمات المعهد التدريبية: برامج تدريب للأفراد والمنشآت، استشارات تطوير، شهادات معتمدة وحقائب تدريبية احترافية."}
        path="/services"
      />
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />

        <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
          <div className="text-center">
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="text-3xl md:text-5xl font-black text-white mb-3">{t("services.hero.title")}</motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              className="text-white/70 text-sm">{t("services.hero.subtitle")}</motion.p>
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
                  {t("services.browse")} <ArrowLeft className="w-3 h-3" />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="gradient-hero py-16 relative overflow-hidden">
          <div className="absolute inset-0 gradient-primary opacity-15" />
          <div className="container text-center relative z-10">
            <h2 className="text-2xl md:text-3xl font-black text-white mb-3">{t("services.cta.title")}</h2>
            <p className="text-white/60 mb-6 text-sm">{t("services.cta.subtitle")}</p>
            <Link to="/contact" className="inline-block bg-white text-foreground px-7 py-3 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg">{t("services.cta.button")}</Link>
          </div>
        </motion.section>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default ServicesPage;
