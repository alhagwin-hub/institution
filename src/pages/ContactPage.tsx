import Seo from "@/components/Seo";
import { Phone, Smartphone, Mail, MapPin, Clock } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";
import { useLanguage } from "@/contexts/LanguageContext";
import { useInstituteInfo } from "@/hooks/useInstituteInfo";

const ContactPage = () => {
  const { t } = useLanguage();
  const info = useInstituteInfo();

  const contactItems = [
    { icon: Phone, title: t("contact.phone.title"), content: <a href={`tel:${info.institute_phone}`} className="text-muted-foreground hover:text-primary transition-colors" dir="ltr">{info.institute_phone}</a> },
    { icon: Smartphone, title: t("contact.mobile.title"), content: <a href={`tel:${info.institute_mobile}`} className="text-muted-foreground hover:text-primary transition-colors" dir="ltr">{info.institute_mobile}</a> },
    { icon: Mail, title: t("contact.email.title"), content: <a href={`mailto:${info.institute_email}`} className="text-muted-foreground hover:text-primary transition-colors">{info.institute_email}</a> },
    { icon: MapPin, title: t("contact.location.title"), content: <p className="text-muted-foreground">{info.institute_address || t("contact.location.content")}</p> },
    { icon: Clock, title: t("contact.hours.title"), content: <p className="text-muted-foreground">{info.institute_hours || t("contact.hours.content")}</p> },
  ];

  return (
    <PageTransition>
      <Seo
        title={"تواصل معنا | معهد بناء المستقبل المشرق"}
        description={"أرقام التواصل والعنوان وساعات العمل والواتساب للتسجيل والاستفسار عن الدورات في معهد بناء المستقبل المشرق."}
        path="/contact"
        jsonLd={{"@context":"https://schema.org","@type":"LocalBusiness","name":"معهد بناء المستقبل المشرق العالي للتدريب","url":"https://bbf.edu.sa/contact","telephone":"+966559469814","image":"https://bbf.edu.sa/logo.png","address":{"@type":"PostalAddress","streetAddress":"سعد بن الحارث","addressLocality":"خميس مشيط","postalCode":"62451","addressCountry":"SA"},"openingHours":"Sa-Th 08:00-21:00"}}
      />
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />

        <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
          <div className="text-center">
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="text-3xl md:text-5xl font-black text-white mb-3">{t("contact.hero.title")}</motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              className="text-white/70 text-sm">{t("contact.hero.subtitle")}</motion.p>
          </div>
        </ShaderHero>

        <div className="container py-16 flex-1">
          <motion.div variants={staggerContainer} initial="hidden" animate="show"
            className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <motion.div variants={fadeUp}>
              <h2 className="text-2xl font-black text-foreground mb-8">{t("contact.info.title")}</h2>
              <div className="space-y-5">
                {contactItems.map((item) => (
                  <div key={item.title} className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center shrink-0 shadow-sm">
                      <item.icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-0.5 text-sm">{item.title}</h3>
                      <div className="text-sm">{item.content}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div variants={fadeUp} className="card-modern p-8 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mb-5 shadow-sm">
                <Phone className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">{t("contact.whatsapp.title")}</h3>
              <p className="text-muted-foreground mb-6 text-sm">{t("contact.whatsapp.subtitle")}</p>
              <a href={`https://wa.me/${info.institute_whatsapp}?text=${encodeURIComponent(t("contact.whatsapp.message"))}`} target="_blank" rel="noopener noreferrer"
                className="gradient-primary text-white px-7 py-3 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm">
                {t("contact.whatsapp.button")}
              </a>
            </motion.div>
          </motion.div>
        </div>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default ContactPage;
