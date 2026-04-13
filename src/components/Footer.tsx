import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";

const Footer = () => (
  <footer className="bg-foreground text-primary-foreground py-12">
    <div className="container">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <h3 className="text-xl font-bold mb-4">معهد بناء المستقبل المشرق</h3>
          <p className="text-primary-foreground/70 text-sm leading-relaxed">
            معهد تدريبي معتمد من المؤسسة العامة للتدريب التقني والمهني، نقدم برامج تدريبية احترافية لتأهيل الكوادر الوطنية.
          </p>
        </div>

        <div>
          <h4 className="font-bold mb-4">روابط سريعة</h4>
          <ul className="space-y-2 text-sm text-primary-foreground/70">
            <li><Link to="/" className="hover:text-primary-foreground transition-colors">الرئيسية</Link></li>
            <li><Link to="/services" className="hover:text-primary-foreground transition-colors">خدماتنا</Link></li>
            <li><Link to="/courses" className="hover:text-primary-foreground transition-colors">الدورات</Link></li>
            <li><Link to="/about" className="hover:text-primary-foreground transition-colors">من نحن</Link></li>
            <li><Link to="/contact" className="hover:text-primary-foreground transition-colors">تواصل معنا</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-4">تواصل معنا</h4>
          <ul className="space-y-3 text-sm text-primary-foreground/70">
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 shrink-0" />
              <span dir="ltr">+966 55 946 9814</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 shrink-0" />
              <span>info@bbf-institute.com</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>المملكة العربية السعودية</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-primary-foreground/20 mt-10 pt-6 text-center text-sm text-primary-foreground/50">
        جميع الحقوق محفوظة © {new Date().getFullYear()} معهد بناء المستقبل المشرق
      </div>
    </div>
  </footer>
);

export default Footer;
