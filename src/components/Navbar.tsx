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
} from "lucide-react";
import logo from "@/assets/logo.png";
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

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useStudentAuth();
  const { data: categories = [] } = useCategories();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const studentLink = user
    ? { href: "/student/dashboard", label: "لوحتي", icon: GraduationCap }
    : { href: "/student/login", label: "تسجيل الدخول", icon: LogIn };

  const isActive = (href: string) => location.pathname === href;

  return (
    <nav
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled ? "glass shadow-sm" : "bg-background/95 backdrop-blur-sm"
      )}
    >
      <div className="container flex items-center justify-between h-16 gap-2">
        {/* الشعار */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <div className="bg-white/95 rounded-2xl overflow-hidden inline-block shadow-sm">
            <img
              src={logo}
              alt="معهد بناء المستقبل المشرق"
              className="h-12 w-12 object-cover block group-hover:scale-105 transition-transform"
            />
          </div>
        </Link>

        {/* قائمة سطح المكتب */}
        <NavigationMenu dir="rtl" className="hidden md:flex max-w-none">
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
                  الرئيسية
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
                الدورات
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
                          <div className="text-sm font-bold">جميع الدورات</div>
                          <div className="text-xs text-white/80">
                            تصفح كل الدورات التدريبية المتاحة
                          </div>
                        </div>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  {categories.slice(0, 6).map((cat) => (
                    <li key={cat.id}>
                      <NavigationMenuLink asChild>
                        <Link
                          to={`/courses?category=${cat.id}`}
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

            {/* خدماتنا - قائمة منسدلة بوصف */}
            <NavigationMenuItem>
              <NavigationMenuTrigger
                className={cn(
                  "h-9 px-4 text-sm",
                  isActive("/services") && "text-primary bg-primary-light"
                )}
              >
                خدماتنا
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[380px] gap-1 p-3">
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/services"
                        className="flex items-start gap-3 rounded-md p-3 hover:bg-muted transition-colors"
                      >
                        <Award className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <div className="text-sm font-semibold">
                            البرامج التدريبية
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            دورات معتمدة بشهادات احترافية
                          </div>
                        </div>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/services"
                        className="flex items-start gap-3 rounded-md p-3 hover:bg-muted transition-colors"
                      >
                        <Briefcase className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <div className="text-sm font-semibold">
                            الاستشارات المهنية
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            توجيه مهني وتأهيل لسوق العمل
                          </div>
                        </div>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/services"
                        className="flex items-start gap-3 rounded-md p-3 hover:bg-muted transition-colors"
                      >
                        <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <div>
                          <div className="text-sm font-semibold">
                            ورش العمل المتخصصة
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            ورش قصيرة بمهارات عملية
                          </div>
                        </div>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                </ul>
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
                المعهد
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[260px] gap-1 p-2">
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/about"
                        className="flex items-center gap-3 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <Info className="w-4 h-4 text-primary shrink-0" />
                        <span>من نحن</span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink asChild>
                      <Link
                        to="/about"
                        className="flex items-center gap-3 rounded-md p-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <Users className="w-4 h-4 text-primary shrink-0" />
                        <span>فريق العمل</span>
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
                        <span>تواصل معنا</span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>

        {/* أزرار جانب اليسار */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <Button asChild variant="outline" size="sm">
            <Link to={studentLink.href} className="gap-1.5">
              <studentLink.icon className="w-3.5 h-3.5" />
              {studentLink.label}
            </Link>
          </Button>
          <Link
            to="/courses"
            className="gradient-primary text-white px-5 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity shadow-sm"
          >
            ابدأ الآن
          </Link>
        </div>

        {/* قائمة الجوال — Popover */}
        <Popover open={mobileOpen} onOpenChange={setMobileOpen}>
          <PopoverTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" aria-label="القائمة">
              <Menu className="w-5 h-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-72 p-2 md:hidden"
          >
            <div className="flex flex-col gap-0.5">
              <MobileLink to="/" onClose={() => setMobileOpen(false)}>
                الرئيسية
              </MobileLink>

              <div className="px-3 py-2 text-xs font-bold text-muted-foreground">
                الدورات
              </div>
              <MobileLink to="/courses" onClose={() => setMobileOpen(false)}>
                جميع الدورات
              </MobileLink>
              {categories.slice(0, 5).map((cat) => (
                <MobileLink
                  key={cat.id}
                  to={`/courses?category=${cat.id}`}
                  onClose={() => setMobileOpen(false)}
                  indent
                >
                  {cat.name}
                </MobileLink>
              ))}

              <div className="h-px bg-border my-1" />

              <MobileLink to="/services" onClose={() => setMobileOpen(false)}>
                خدماتنا
              </MobileLink>
              <MobileLink to="/about" onClose={() => setMobileOpen(false)}>
                من نحن
              </MobileLink>
              <MobileLink to="/contact" onClose={() => setMobileOpen(false)}>
                تواصل معنا
              </MobileLink>

              <div className="h-px bg-border my-1" />

              <Link
                to={studentLink.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium border border-border mx-1 my-1"
              >
                <studentLink.icon className="w-4 h-4" />
                {studentLink.label}
              </Link>
              <Link
                to="/courses"
                onClick={() => setMobileOpen(false)}
                className="block text-center gradient-primary text-white px-4 py-2.5 rounded-lg text-sm font-semibold mx-1"
              >
                ابدأ الآن
              </Link>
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
