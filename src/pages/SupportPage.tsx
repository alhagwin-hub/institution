import { Headset, MessageCircle, Phone } from "lucide-react";
import MetroHero from "@/components/ui/scroll-locked-video-hero";
import Seo from "@/components/Seo";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

const SupportPage = () => {
  const { lang, dir } = useLanguage();
  const en = lang === "en";
  return (
    <PageTransition>
      <Seo
        title="الدعم الفني | معهد بناء المستقبل المشرق"
        description="تواصل مع الدعم الفني لمعهد بناء المستقبل المشرق لحل مشكلات الموقع والحسابات والمحاضرات."
        path="/support"
      />
      <div className="min-h-screen flex flex-col" dir={dir}>
        <TopBar />
        <Navbar />
        <MetroHero
          title={en ? "TECHNICAL SUPPORT" : "الدعم الفني"}
          scrollHint={en ? "SCROLL" : "مرّر للأسفل"}
          tagline={en ? "We are here to help you" : "نحن هنا لمساعدتك"}
        />
        <main className="container flex-1 py-12">
          <section className="card-modern max-w-2xl mx-auto p-8 text-center">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4">
              <Headset className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground">{en ? "Technical Support" : "الدعم الفني"}</h1>
            <p className="text-muted-foreground mt-3">
              {en
                ? "Facing a problem with the website, your account or a lecture? Write your issue briefly and our team will reply to you privately."
                : "تواجه مشكلة في الموقع أو حسابك أو المحاضرات؟ اكتب مشكلتك باختصار وسيتواصل معك فريق الدعم على الخاص."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
              <Button asChild size="lg">
                <a href="https://wa.me/966578979670" target="_blank" rel="noopener noreferrer" className="gap-2">
                  <MessageCircle className="w-5 h-5" /> {en ? "WhatsApp" : "تواصل واتساب"}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="tel:0578979670" className="gap-2">
                  <Phone className="w-5 h-5" /> <span dir="ltr">0578979670</span>
                </a>
              </Button>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
};

export default SupportPage;
