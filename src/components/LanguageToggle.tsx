import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

const LanguageToggle = ({ className }: { className?: string }) => {
  const { toggleLang, t, lang } = useLanguage();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleLang}
      aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      className={cn("gap-1.5", className)}
    >
      <Languages className="w-3.5 h-3.5" />
      {t("switchLang")}
    </Button>
  );
};

export default LanguageToggle;
