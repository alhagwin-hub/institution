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
      className={cn(
        "gap-1.5 font-bold border-primary/40 text-primary bg-primary-light/60 hover:bg-primary hover:text-primary-foreground transition-colors",
        className
      )}
    >
      <Languages className="w-4 h-4" />
      <span>{t("switchLang")}</span>
    </Button>
  );
};

export default LanguageToggle;
