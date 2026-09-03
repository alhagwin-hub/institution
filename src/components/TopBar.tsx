import { Phone, Mail, Instagram, Twitter } from "lucide-react";
import { useInstituteInfo } from "@/hooks/useInstituteInfo";

const TopBar = () => {
  const info = useInstituteInfo();
  return (
    <div className="gradient-dark text-white/90 py-2 text-xs">
      <div className="container flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href={info.institute_twitter} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors p-1">
            <Twitter className="w-3.5 h-3.5" />
          </a>
          <a href={info.institute_instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors p-1">
            <Instagram className="w-3.5 h-3.5" />
          </a>
        </div>
        <div className="flex items-center gap-5">
          <a href={`mailto:${info.institute_email}`} className="flex items-center gap-1.5 hover:text-white transition-colors">
            <span className="hidden sm:inline">{info.institute_email}</span>
            <Mail className="w-3.5 h-3.5" />
          </a>
          <a href={`tel:${info.institute_phone}`} className="flex items-center gap-1.5 hover:text-white transition-colors" dir="ltr">
            <span className="hidden sm:inline">{info.institute_phone}</span>
            <Phone className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
