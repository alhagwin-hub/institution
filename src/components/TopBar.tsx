import { Phone, Mail, Instagram, Twitter } from "lucide-react";

const TopBar = () => (
  <div className="gradient-dark text-white/90 py-2 text-xs">
    <div className="container flex items-center justify-between">
      <div className="flex items-center gap-3">
        <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors p-1">
          <Twitter className="w-3.5 h-3.5" />
        </a>
        <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors p-1">
          <Instagram className="w-3.5 h-3.5" />
        </a>
      </div>
      <div className="flex items-center gap-5">
        <a href="mailto:info@bbf-institute.com" className="flex items-center gap-1.5 hover:text-white transition-colors">
          <span className="hidden sm:inline">info@bbf-institute.com</span>
          <Mail className="w-3.5 h-3.5" />
        </a>
        <a href="tel:+966559469814" className="flex items-center gap-1.5 hover:text-white transition-colors" dir="ltr">
          <span className="hidden sm:inline">+966 55 946 9814</span>
          <Phone className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  </div>
);

export default TopBar;
