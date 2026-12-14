import { useSiteSettings } from "@/hooks/useCoursesData";
import logoFallback from "@/assets/logo.png";

export const INSTITUTE_DEFAULTS = {
  institute_logo_url: "",
  institute_address: "سعد بن الحارث، خميس مشيط 62451، المملكة العربية السعودية",
  institute_phone: "0172381256",
  institute_mobile: "0559469814",
  institute_whatsapp: "966559469814",
  institute_email: "info@bbf-institute.com",
  institute_hours: "الأحد - الخميس: 8 صباحاً - 10 مساءً",
  institute_twitter: "https://twitter.com",
  institute_instagram: "https://instagram.com",
};

export type InstituteInfo = typeof INSTITUTE_DEFAULTS & { logo: string };

export const useInstituteInfo = (): InstituteInfo => {
  const { data: settings = {} } = useSiteSettings();
  const merged = { ...INSTITUTE_DEFAULTS };
  (Object.keys(INSTITUTE_DEFAULTS) as (keyof typeof INSTITUTE_DEFAULTS)[]).forEach((k) => {
    if (settings[k]) merged[k] = settings[k];
  });
  return { ...merged, logo: merged.institute_logo_url || logoFallback };
};
