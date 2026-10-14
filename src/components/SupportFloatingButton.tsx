import { motion } from "framer-motion";
import { Headset } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";

const SupportFloatingButton = () => {
  const { lang } = useLanguage();
  const { pathname } = useLocation();
  if (pathname === "/support" || pathname.startsWith("/live")) return null;
  const label = lang === "en" ? "Technical Support" : "الدعم الفني";
  return (
    <motion.div
      className="fixed bottom-24 right-6 z-50"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 1.1, type: "spring", stiffness: 200 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      <Link
        to="/support"
        aria-label={label}
        title={label}
        className="w-14 h-14 rounded-full gradient-primary text-primary-foreground flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow"
      >
        <Headset className="w-7 h-7" />
      </Link>
    </motion.div>
  );
};

export default SupportFloatingButton;
