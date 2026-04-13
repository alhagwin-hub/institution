import { Phone, Mail, MapPin, Clock } from "lucide-react";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const ContactPage = () => (
  <div className="min-h-screen flex flex-col">
    <TopBar />
    <Navbar />

    <section className="bg-primary py-16">
      <div className="container text-center text-primary-foreground">
        <h1 className="text-3xl md:text-5xl font-bold mb-4">تواصل معنا</h1>
        <p className="text-lg opacity-90">نسعد بتواصلك معنا والإجابة على جميع استفساراتك</p>
      </div>
    </section>

    <div className="container py-16 flex-1">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl mx-auto">
        {/* Contact Info */}
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-8">معلومات التواصل</h2>
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center shrink-0">
                <Phone className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-foreground mb-1">الهاتف</h3>
                <a href="tel:+966559469814" className="text-muted-foreground hover:text-primary transition-colors" dir="ltr">+966 55 946 9814</a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-foreground mb-1">البريد الإلكتروني</h3>
                <a href="mailto:info@bbf-institute.com" className="text-muted-foreground hover:text-primary transition-colors">info@bbf-institute.com</a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-foreground mb-1">الموقع</h3>
                <p className="text-muted-foreground">المملكة العربية السعودية</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-foreground mb-1">أوقات العمل</h3>
                <p className="text-muted-foreground">الأحد - الخميس: 8 صباحاً - 10 مساءً</p>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp CTA */}
        <div className="bg-card rounded-xl p-8 shadow-sm border flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 rounded-full bg-primary-light flex items-center justify-center mb-6">
            <Phone className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-3">تواصل عبر واتساب</h3>
          <p className="text-muted-foreground mb-6">للاستفسار السريع والتسجيل في الدورات</p>
          <a
            href="https://wa.me/966559469814?text=مرحباً، أود الاستفسار عن البرامج التدريبية"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-primary text-primary-foreground px-8 py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
          >
            تواصل الآن عبر واتساب
          </a>
        </div>
      </div>
    </div>

    <Footer />
  </div>
);

export default ContactPage;
