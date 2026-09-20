import { useEffect } from "react";
import { useSiteSettings } from "@/hooks/useCoursesData";
import { applyThemeColor, DEFAULT_THEME_COLOR, isThemeColor } from "@/lib/theme";

const ThemeSync = () => {
  const { data: settings } = useSiteSettings();

  useEffect(() => {
    const selected = settings?.theme_primary_color;
    applyThemeColor(selected && isThemeColor(selected) ? selected : DEFAULT_THEME_COLOR);
  }, [settings]);

  return null;
};

export default ThemeSync;