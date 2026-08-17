import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";
import logo from "@/assets/logo.png";
import { useLanguage } from "@/contexts/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();
  return (
  <footer className="gradient-dark text-white pt-16 pb-8">
    <div className="container">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
        <div>
          <div className="bg-white/95 rounded-2xl inline-block mb-5 overflow-hidden">
            <img src={logo} alt={t("common.instituteAlt")} className="h-28 w-28 object-cover block" />
          </div>
          <p className="text-white/60 text-sm leading-relaxed max-w-xs">
            {t("common.footer.desc")}
          </p>
        </div>

        <div>
          <h4 className="font-bold mb-5 text-white font-heading">{t("common.footer.quickLinks")}</h4>
          <ul className="space-y-3 text-sm text-white/60">
            {[
              { label: t("nav.home"), href: "/" },
              { label: t("nav.services"), href: "/services" },
              { label: t("nav.courses"), href: "/courses" },
              { label: t("nav.about"), href: "/about" },
              { label: t("nav.contact"), href: "/contact" },
            ].map((link) => (
              <li key={link.href}>
                <Link to={link.href} className="hover:text-white transition-colors duration-200">{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-5 text-white font-heading">{t("common.footer.contactUs")}</h4>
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
              <span>{t("common.footer.country")}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
        <span>{t("common.footer.rights")} {new Date().getFullYear()} {t("common.instituteAlt")}</span>
        <div className="flex items-center gap-4">
          <Link to="/privacy-policy" className="hover:text-white/80 transition-colors">
            {t("common.footer.privacy")}
          </Link>
          <Link to="/terms" className="hover:text-white/80 transition-colors">
            {t("common.footer.terms")}
          </Link>
          <Link to="/admin-login" className="hover:text-white/80 transition-colors">
            {t("common.footer.adminLogin")}
          </Link>
        </div>
      </div>
    </div>
  </footer>
  );
};

export default Footer;
