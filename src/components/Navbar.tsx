import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, GraduationCap, LogIn } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import logo from "@/assets/logo.png";
import { useStudentAuth } from "@/contexts/StudentAuthContext";

const navItems = [
  { label: "الرئيسية", href: "/" },
  { label: "خدماتنا", href: "/services" },
  { label: "الدورات", href: "/courses" },
  { label: "من نحن", href: "/about" },
  { label: "تواصل معنا", href: "/contact" },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { user } = useStudentAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const studentLink = user
    ? { href: "/student/dashboard", label: "لوحتي", icon: GraduationCap }
    : { href: "/student/login", label: "تسجيل دخول", icon: LogIn };

  return (
    <nav className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "glass shadow-sm" : "bg-background/95 backdrop-blur-sm"}`}>
      <div className="container flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="bg-white/95 rounded-2xl p-2 inline-block shadow-sm">
            <img
              src={logo}
              alt="معهد بناء المستقبل المشرق"
              className="h-12 w-auto object-contain block group-hover:scale-105 transition-transform"
            />
          </div>
        </Link>

        <ul className="hidden md:flex items-center gap-0.5">
          {navItems.map((item) => (
            <li key={item.label}>
              <Link
                to={item.href}
                className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  location.pathname === item.href
                    ? "text-primary bg-primary-light"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden md:flex items-center gap-2">
          <Link
            to={studentLink.href}
            className="inline-flex items-center gap-1.5 border border-border text-foreground px-4 py-2 rounded-xl text-xs font-semibold hover:bg-muted transition-colors"
          >
            <studentLink.icon className="w-3.5 h-3.5" />
            {studentLink.label}
          </Link>
          <Link
            to="/courses"
            className="gradient-primary text-white px-5 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity shadow-sm"
          >
            ابدأ الآن
          </Link>
        </div>

        <button className="md:hidden p-2 rounded-lg hover:bg-muted transition-colors" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden border-t border-border/50"
          >
            <ul className="container flex flex-col gap-1 py-3">
              {navItems.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      location.pathname === item.href
                        ? "text-primary bg-primary-light"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to={studentLink.href}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border border-border"
                >
                  <studentLink.icon className="w-4 h-4" />
                  {studentLink.label}
                </Link>
              </li>
              <li className="mt-1">
                <Link to="/courses" onClick={() => setIsOpen(false)}
                  className="block text-center gradient-primary text-white px-4 py-3 rounded-xl text-sm font-semibold">
                  ابدأ الآن
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
