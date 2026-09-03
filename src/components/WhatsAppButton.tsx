import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useInstituteInfo } from "@/hooks/useInstituteInfo";

const WhatsAppButton = () => {
  const { t } = useLanguage();
  const info = useInstituteInfo();
  return (
  <motion.a
    href={`https://wa.me/${info.institute_whatsapp}?text=${encodeURIComponent(t("common.whatsapp.text"))}`}
    target="_blank"
    rel="noopener noreferrer"
    className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-[#25D366] rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow"
    initial={{ scale: 0 }}
    animate={{ scale: 1 }}
    transition={{ delay: 1, type: "spring", stiffness: 200 }}
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.95 }}
    aria-label={t("common.whatsapp.aria")}
  >
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" className="w-8 h-8" fill="white">
      <path d="M16.004 0h-.008C7.174 0 0 7.176 0 16c0 3.5 1.13 6.742 3.05 9.38L1.054 31.35l6.18-1.963A15.9 15.9 0 0 0 16.004 32C24.826 32 32 24.822 32 16S24.826 0 16.004 0zm9.35 22.59c-.396 1.116-1.95 2.042-3.21 2.312-.864.182-1.99.328-5.786-1.244-4.856-2.012-7.978-6.932-8.22-7.254-.23-.322-1.94-2.586-1.94-4.932s1.228-3.498 1.664-3.976c.436-.478.95-.598 1.268-.598.316 0 .632.004.908.016.292.014.684-.11 1.07.816.396.952 1.346 3.298 1.466 3.538.118.24.198.52.04.842-.16.322-.24.522-.478.804-.24.282-.504.63-.72.846-.238.24-.488.498-.21.976s1.236 2.04 2.654 3.306c1.822 1.628 3.36 2.134 3.836 2.372.478.24.756.2 1.034-.118.278-.32 1.194-1.392 1.512-1.87.316-.478.634-.396 1.07-.238.436.16 2.782 1.312 3.258 1.55.478.24.794.358.912.556.118.198.118 1.148-.278 2.264z"/>
    </svg>
  </motion.a>
  );
};

export default WhatsAppButton;
