import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Lang = "ar" | "en";

const dict = {
  ar: {
    home: "الرئيسية",
    courses: "الدورات",
    allCourses: "جميع الدورات",
    allCoursesDesc: "تصفح كل الدورات التدريبية المتاحة",
    services: "خدماتنا",
    allServices: "جميع خدماتنا",
    allServicesDesc: "تعرّف على كل ما يقدمه المعهد",
    programs: "البرامج التدريبية",
    programsDesc: "دورات معتمدة بشهادات احترافية",
    consult: "احجز استشارة",
    consultDesc: "تواصل معنا لخدمة مخصصة",
    institute: "المعهد",
    about: "من نحن",
    contact: "تواصل معنا",
    myDashboard: "لوحتي",
    login: "تسجيل الدخول",
    menu: "القائمة",
    switchLang: "English",
  },
  en: {
    home: "Home",
    courses: "Courses",
    allCourses: "All Courses",
    allCoursesDesc: "Browse all available training courses",
    services: "Services",
    allServices: "All Services",
    allServicesDesc: "Discover everything the institute offers",
    programs: "Training Programs",
    programsDesc: "Accredited courses with professional certificates",
    consult: "Book a Consultation",
    consultDesc: "Contact us for a tailored service",
    institute: "Institute",
    about: "About Us",
    contact: "Contact Us",
    myDashboard: "My Dashboard",
    login: "Login",
    menu: "Menu",
    switchLang: "العربية",
  },
} as const;

export type TranslationKey = keyof typeof dict.ar;

type LanguageContextValue = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
};

const defaultValue: LanguageContextValue = {
  lang: "ar",
  dir: "rtl",
  setLang: () => {},
  toggleLang: () => {},
  t: (key: TranslationKey) => dict.ar[key],
};

const LanguageContext = createContext<LanguageContextValue>(defaultValue);

const STORAGE_KEY = "site-lang";

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === "undefined") return "ar";
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "en" || saved === "ar" ? saved : "ar";
  });

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang, dir]);

  const setLang = (l: Lang) => setLangState(l);
  const toggleLang = () => setLangState((p) => (p === "ar" ? "en" : "ar"));
  const t = (key: TranslationKey) => dict[lang][key];

  return (
    <LanguageContext.Provider value={{ lang, dir, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  return useContext(LanguageContext);
};
