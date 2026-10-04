import Seo from "@/components/Seo";
import { ShieldCheck, Users, Lightbulb, BookOpen, HeadphonesIcon, Award } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import AgenticFactory3D from "@/components/ui/agentic-factory-3d";
import { useLanguage } from "@/contexts/LanguageContext";

const AboutPage = () => {
  const { t } = useLanguage();

  const features = [
    { icon: ShieldCheck, title: t("about.feature1.title"), desc: t("about.feature1.desc") },
    { icon: Users, title: t("about.feature2.title"), desc: t("about.feature2.desc") },
    { icon: Lightbulb, title: t("about.feature3.title"), desc: t("about.feature3.desc") },
    { icon: BookOpen, title: t("about.feature4.title"), desc: t("about.feature4.desc") },
    { icon: HeadphonesIcon, title: t("about.feature5.title"), desc: t("about.feature5.desc") },
    { icon: Award, title: t("about.feature6.title"), desc: t("about.feature6.desc") },
  ];


  return (
    <PageTransition>
      <Seo
        title={"من نحن | معهد بناء المستقبل المشرق العالي للتدريب"}
        description={"تعرف على معهد بناء المستقبل المشرق العالي للتدريب: الرؤية والرسالة والاعتمادات وفريق المدربين وبيئة التدريب."}
        path="/about"
      />
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />

        <section className="about-dark relative w-full">
          <AgenticFactory3D height="calc(100vh - 100px)" />
          <div className="pointer-events-none absolute inset-x-0 top-40 z-10 flex justify-center">
            <motion.h1
              initial={{ opacity: 0, y: 30, letterSpacing: "0.3em" }}
              animate={{ opacity: 1, y: 0, letterSpacing: "0em" }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="text-4xl md:text-6xl font-black text-primary-foreground drop-shadow-lg"
            >
              {t("about.hero.title")}
            </motion.h1>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 z-10 bg-gradient-to-b from-transparent to-background" />
        </section>

        <div className="about-dark flex-1"><div className="container py-16">
          <div className="max-w-3xl mx-auto mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <h2 className="text-2xl md:text-3xl font-black text-foreground mb-5">{t("about.institute.title")}</h2>
              <p className="text-muted-foreground leading-relaxed mb-4 text-sm">
                {t("about.institute.desc1")}
              </p>
              <p className="text-muted-foreground leading-relaxed text-sm mb-8">
                {t("about.institute.desc2")}
              </p>
              <div className="flex items-center justify-center gap-12">
                {[
                  { value: "+1000", label: t("about.stat.trainee") },
                  { value: "+30", label: t("about.stat.course") },
                ].map((s, i) => (
                  <div key={i} className="text-center">
                    <p className="text-4xl font-black text-gradient">{s.value}</p>
                    <p className="text-muted-foreground mt-1 text-sm">{s.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-10">
            <span className="text-primary text-sm font-semibold">{t("about.features.tag")}</span>
            <h2 className="text-2xl md:text-3xl font-black text-foreground mt-2">{t("about.features.title")}</h2>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <motion.div key={f.title} variants={fadeUp} className="card-modern p-7 text-center">
                <div className="w-14 h-14 rounded-2xl gradient-primary mx-auto flex items-center justify-center mb-5 shadow-sm">
                  <f.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-base font-bold text-card-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-xs">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div></div>

        <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="gradient-hero py-16 relative overflow-hidden">
          <div className="absolute inset-0 gradient-primary opacity-15" />
          <div className="container text-center relative z-10">
            <h2 className="text-2xl md:text-3xl font-black text-white mb-3">{t("about.cta.title")}</h2>
            <p className="text-white/60 mb-6 text-sm">{t("about.cta.subtitle")}</p>
            <Link to="/courses" className="inline-block bg-white text-foreground px-7 py-3 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg">{t("about.cta.button")}</Link>
          </div>
        </motion.section>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default AboutPage;
