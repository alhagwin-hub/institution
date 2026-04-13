import { Phone, Mail, Instagram, Twitter } from "lucide-react";

const TopBar = () => (
  <div className="bg-primary text-primary-foreground py-2 text-sm">
    <div className="container flex items-center justify-between">
      <div className="flex items-center gap-4">
        <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
          <Twitter className="w-4 h-4" />
        </a>
        <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
          <Instagram className="w-4 h-4" />
        </a>
      </div>
      <div className="flex items-center gap-6">
        <a href="mailto:info@bbf-institute.com" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <span className="hidden sm:inline">info@bbf-institute.com</span>
          <Mail className="w-4 h-4" />
        </a>
        <a href="tel:+966559469814" className="flex items-center gap-2 hover:opacity-80 transition-opacity" dir="ltr">
          <span className="hidden sm:inline">+966 55 946 9814</span>
          <Phone className="w-4 h-4" />
        </a>
      </div>
    </div>
  </div>
);

export default TopBar;
