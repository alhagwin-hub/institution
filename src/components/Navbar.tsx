import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  GraduationCap,
  LogIn,
  BookOpen,
  Layers,
  Award,
  Users,
  Phone,
  Info,
  Sparkles,
  Briefcase,
  FileText,
} from "lucide-react";
import { ChevronDown } from "lucide-react";
import { useNewsCategories, iconFor } from "@/lib/news";

const NewsCsrMenu = ({ onNavigate, defaultOpen = true }: { onNavigate?: () => void; defaultOpen?: boolean }) => {
  const [open, setOpen] = useState(defaultOpen);
  const { data: csrItems = [] } = useNewsCategories();
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between rounded-md p-2.5 text-sm font-semibold hover:bg-muted transition-colors">
        <span>المسؤولية المجتمعية</span>
        <ChevronDown className={`w-4 h-4 text-primary transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="ps-3 mt-1 space-y-0.5">
          {csrItems.map((c) => (
            <li key={c.id}>
              <Link to={`/news#${c.id}`} onClick={onNavigate}
                className="flex items-center gap-2 rounded-md p-2 text-sm hover:bg-muted transition-colors">
                {(() => { const I = iconFor(c.icon); return <I className="w-4 h-4 text-primary shrink-0" />; })()}
                <span className="text-foreground">{c.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
import { useInstituteInfo } from "@/hooks/useInstituteInfo";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { useCategories } from "@/hooks/useCoursesData";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/contexts/LanguageContext";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useStudentAuth();
  const { data: categories = [] } = useCategories();
  const { t, dir, lang } = useLanguage();
  const info = useInstituteInfo();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const studentLink = user
    ? { href: "/student/dashboard", label: t("myDashboard"), icon: GraduationCap }
    : { href: "/student/login", label: t("login"), icon: LogIn };

  const isActive = (href: string) => location.pathname === href;

  return (
    <nav
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled ? "glass shadow-sm" : "bg-background/95 backdrop-blur-sm"
      )}
    >
      <div className="container flex items-center justify-between h-16 gap-1.5 sm:gap-2">
        {/* الشعار */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <div className="bg-white/95 rounded-2xl overflow-hidden inline-block shadow-sm">
            <img
              src={info.logo}
              alt="معهد بناء المستقبل المشرق"
              className="h-12 w-12 object-cover block group-hover:scale-105 transition-transform"
            />
          </div>
        </Link>

        {/* قائمة سطح المكتب */}
        <NavigationMenu dir={dir} className="hidden md:flex max-w-none">
          <NavigationMenuList className="gap-0.5">
            {/* الرئيسية */}
            <NavigationMenuItem>
              <NavigationMenuLink asChild>
                <Link
                  to="/"
                  className={cn(
                    "inline-flex h-9 items-center px-4 rounded-lg text-sm font-medium transition-colors",
                    isActive("/")
                      ? "text-primary bg-primary-light"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {t("home")}
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>



            {/* الدورات - قائمة منسدلة بالتصنيفات */}
            <NavigationMenuItem>
              <NavigationMenuTrigger
                className={cn(
                  "h-9 px-4 text-sm",
                  isActive("/courses") && "text-primary bg-primary-light"
                )}
              >
                {t("courses")}
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[420px] gap-2 p-3 md:grid-cols-2">
                  <li className="md:col-span-2">
                    <NavigationMenuLink asChild>
                      <Link
                        to="/courses"
                        className="flex items-center gap-3 rounded-lg p-3 gradient-primary text-white hover:opacity-90 transition-opacity"
                      >
                        <BookOpen className="w-5 h-5 shrink-0" />
                        <div>
                          <div className="text-sm font-bold">{t("allCourses")}</div>
                          <div className="text-xs text-white/80">
                            {t("allCoursesDesc")}
                          </div>
                        </div>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  {categories.slice(0, 6).map((cat) => (
                    <li key={cat.id}>
                      <NavigationMenuLink asChild>
                        <Link
                          to={`/courses?category=${encodeURIComponent(cat.name)}`}
                          className="flex items-center gap-2 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                        >
                          <Layers className="w-4 h-4 text-primary shrink-0" />
                          <span className="text-foreground">{cat.name}</span>
                        </Link>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {/* الأخبار */}
            <NavigationMenuItem>
              <NavigationMenuTrigger
                className={cn("h-9 px-4 text-sm", isActive("/news") && "text-primary bg-primary-light")}
              >
                الأخبار
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="w-[300px] p-3">
                  <NewsCsrMenu />
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {/* المعهد - قائمة منسدلة بأيقونات */}
            <NavigationMenuItem>
              <NavigationMenuTrigger
                className={cn(
                  "h-9 px-4 text-sm",
                  (isActive("/about") || isActive("/contact")) &&
                    "text-primary bg-primary-light"
                )}
              >
                {t("institute")}
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[260px] gap-1 p-2">
                  <li className="lg:hidden">
                    <NavigationMenuLink asChild>
                      <Link
                        to="/registration-forms"
                        className="flex items-center gap-3 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                        <span>{t("registrationForms")}</span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/about"
                        className="flex items-center gap-3 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <Info className="w-4 h-4 text-primary shrink-0" />
                        <span>{t("about")}</span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/contact"
                        className="flex items-center gap-3 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <Phone className="w-4 h-4 text-primary shrink-0" />
                        <span>{t("contact")}</span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to={studentLink.href}
                        className="flex items-center gap-3 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <Users className="w-4 h-4 text-primary shrink-0" />
                        <span>{studentLink.label}</span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem className="hidden lg:block">
              <NavigationMenuLink asChild>
                <Link
                  to="/registration-forms"
                  className={cn(
                    "inline-flex h-9 items-center px-3 rounded-lg text-sm font-medium whitespace-nowrap transition-colors",
                    isActive("/registration-forms")
                      ? "text-primary bg-primary-light"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {t("registrationForms")}
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink asChild>
                <Link
                  to="/support"
                  className={cn(
                    "inline-flex h-9 items-center px-4 rounded-lg text-sm font-medium transition-colors",
                    isActive("/support")
                      ? "text-primary bg-primary-light"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {lang === "en" ? "Technical Support" : "الدعم الفني"}
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>

        {/* أزرار جانب اليسار */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <LanguageToggle />
          <Button asChild variant="outline" size="sm">
            <Link to={studentLink.href} className="gap-1.5">
              <studentLink.icon className="w-3.5 h-3.5" />
              {studentLink.label}
            </Link>
          </Button>
        </div>

        {/* زر اللغة وزر لوحتي — ظاهرين دائمًا في الجوال */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <Button asChild size="sm" className="h-9 px-3 gap-1.5 font-bold">
            <Link to={studentLink.href}>
              <studentLink.icon className="w-4 h-4" />
              {studentLink.label}
            </Link>
          </Button>
          <LanguageToggle compact className="px-2.5" />
        </div>

        {/* قائمة الجوال — Popover */}
        <Popover open={mobileOpen} onOpenChange={setMobileOpen}>
          <PopoverTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" aria-label={t("menu")}>
              <Menu className="w-5 h-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-72 p-2 md:hidden"
          >
            <div className="flex flex-col gap-0.5">
              <Link
                to={studentLink.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-bold bg-primary text-primary-foreground mx-1 mb-1"
              >
                <studentLink.icon className="w-4 h-4" />
                {studentLink.label}
              </Link>
              <MobileLink to="/" onClose={() => setMobileOpen(false)}>
                {t("home")}
              </MobileLink>

              <div className="px-3 py-2 text-xs font-bold text-muted-foreground">
                {t("courses")}
              </div>
              <MobileLink to="/courses" onClose={() => setMobileOpen(false)}>
                {t("allCourses")}
              </MobileLink>
              {categories.slice(0, 5).map((cat) => (
                <MobileLink
                  key={cat.id}
                  to={`/courses?category=${encodeURIComponent(cat.name)}`}
                  onClose={() => setMobileOpen(false)}
                  indent
                >
                  {cat.name}
                </MobileLink>
              ))}

              <div className="h-px bg-border my-1" />

              <div className="px-3 py-2 text-xs font-bold text-muted-foreground">الأخبار</div>
              <div className="px-1"><NewsCsrMenu defaultOpen={false} onNavigate={() => setMobileOpen(false)} /></div>
              <MobileLink to="/registration-forms" onClose={() => setMobileOpen(false)}>
                {t("registrationForms")}
              </MobileLink>
              <MobileLink to="/about" onClose={() => setMobileOpen(false)}>
                {t("about")}
              </MobileLink>
              <MobileLink to="/contact" onClose={() => setMobileOpen(false)}>
                {t("contact")}
              </MobileLink>
              <MobileLink to="/support" onClose={() => setMobileOpen(false)}>
                {lang === "en" ? "Technical Support" : "الدعم الفني"}
              </MobileLink>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </nav>
  );
};

const MobileLink = ({
  to,
  children,
  onClose,
  indent = false,
}: {
  to: string;
  children: React.ReactNode;
  onClose: () => void;
  indent?: boolean;
}) => {
  const location = useLocation();
  const active = location.pathname + location.search === to ||
    (to === "/" ? location.pathname === "/" : location.pathname === to);
  return (
    <Link
      to={to}
      onClick={onClose}
      className={cn(
        "block px-3 py-2 rounded-lg text-sm transition-colors",
        indent && "pr-6 text-muted-foreground",
        active
          ? "bg-primary-light text-primary font-semibold"
          : "hover:bg-muted text-foreground"
      )}
    >
      {children}
    </Link>
  );
};

export default Navbar;
