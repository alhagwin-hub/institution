import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";
import logo from "@/assets/logo.png";

const Footer = () => (
  <footer className="gradient-dark text-white pt-16 pb-8">
    <div className="container">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
        <div>
          <div className="bg-white/95 rounded-2xl inline-block mb-5 overflow-hidden">
            <img src={logo} alt="معهد بناء المستقبل المشرق" className="h-28 w-28 object-cover block" />
          </div>
          <p className="text-white/60 text-sm leading-relaxed max-w-xs">
            معهد تدريبي معتمد من المؤسسة العامة للتدريب التقني والمهني، نقدم برامج تدريبية احترافية لتأهيل الكوادر الوطنية.
          </p>
        </div>

        <div>
          <h4 className="font-bold mb-5 text-white font-heading">روابط سريعة</h4>
          <ul className="space-y-3 text-sm text-white/60">
            {[
              { label: "الرئيسية", href: "/" },
              { label: "خدماتنا", href: "/services" },
              { label: "الدورات", href: "/courses" },
              { label: "من نحن", href: "/about" },
              { label: "تواصل معنا", href: "/contact" },
            ].map((link) => (
              <li key={link.label}>
                <Link to={link.href} className="hover:text-white transition-colors duration-200">{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-5 text-white font-heading">تواصل معنا</h4>
          <ul className="space-y-4 text-sm text-white/60">
            <li className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4 text-primary-glow" />
              </div>
              <span dir="ltr">+966 55 946 9814</span>
            </li>
            <li className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-primary-glow" />
              </div>
              <span>info@bbf-institute.com</span>
            </li>
            <li className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-primary-glow" />
              </div>
              <span>المملكة العربية السعودية</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
        <span>جميع الحقوق محفوظة © {new Date().getFullYear()} معهد بناء المستقبل المشرق</span>
        <div className="flex items-center gap-4">
          <Link to="/privacy-policy" className="hover:text-white/80 transition-colors">
            سياسة الخصوصية
          </Link>
          <Link to="/terms" className="hover:text-white/80 transition-colors">
            الشروط والأحكام
          </Link>
          <Link to="/admin-login" className="hover:text-white/80 transition-colors">
            تسجيل الإدارة
          </Link>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
