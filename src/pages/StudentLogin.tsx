import { logLogin } from "@/lib/logLogin";
import ContactAdminPasswordDialog from "@/components/ContactAdminPasswordDialog";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { LogIn, Loader2, Eye, EyeOff, Home } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { AnimatedCharacters } from "@/components/ui/animated-characters-login";
import { useLanguage } from "@/contexts/LanguageContext";

const StudentLogin = () => {
  const [forgotOpen, setForgotOpen] = useState(false);
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { user } = useStudentAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate("/student/dashboard", { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    await logLogin(email, "student", error?.message);
    setLoading(false);
    if (error) {
      const notConfirmed = (error as { code?: string }).code === "email_not_confirmed" || /not confirmed/i.test(error.message);
      if (notConfirmed) {
        const ar = lang === "ar";
        toast.error(ar ? "لم يتم تأكيد بريدك بعد. افتحي رسالة التأكيد في بريدك." : "Your email isn't confirmed yet. Open the confirmation email.", {
          duration: 10000,
          action: {
            label: ar ? "إعادة الإرسال" : "Resend",
            onClick: async () => {
              const { error: rErr } = await supabase.auth.resend({
                type: "signup", email,
                options: { emailRedirectTo: `${window.location.origin}/student/thanks` },
              });
              if (rErr) toast.error(ar ? "تعذر الإرسال، حاولي بعد دقيقة" : "Could not resend, try again shortly");
              else toast.success(ar ? "تم إرسال رسالة التأكيد" : "Confirmation email sent");
            },
          },
        });
        return;
      }
      toast.error(error.message.includes("Invalid") ? t("student.login.errorInvalid") : error.message);
      return;
    }
    toast.success(t("student.login.success"));
    navigate("/student/dashboard", { replace: true });
  };

  return (
    <PageTransition>
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background overflow-hidden" dir="ltr">
        {/* Left: animated characters */}
        <div className="hidden lg:flex relative items-end justify-center bg-gradient-to-br from-muted/40 via-background to-muted/30 overflow-hidden">
          <div className="absolute top-8 left-8 flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <LogIn className="w-5 h-5 text-white" />
            </div>
            <span className="font-black text-foreground">{t("student.login.title")}</span>
          </div>

          <AnimatedCharacters
            isTyping={isTyping}
            isPasswordVisible={showPassword}
            passwordLength={password.length}
          />

          {/* Decorative dots */}
          <div className="absolute top-1/4 right-12 w-3 h-3 rounded-full bg-primary/40" />
          <div className="absolute top-1/3 left-16 w-2 h-2 rounded-full bg-foreground/20" />
          <div className="absolute bottom-1/3 right-20 w-2 h-2 rounded-full bg-foreground/20" />
        </div>

        {/* Right: login form */}
        <div className="flex items-center justify-center p-6 lg:p-12" dir="rtl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-sm"
          >
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-2 justify-center mb-8">
              <div className="w-11 h-11 rounded-2xl gradient-primary flex items-center justify-center">
                <LogIn className="w-6 h-6 text-white" />
              </div>
              <span className="font-black text-lg text-foreground">{t("student.login.title")}</span>
            </div>

            <div className="text-center lg:text-right mb-8">
              <h1 className="text-2xl md:text-3xl font-black text-foreground mb-2">
                {t("student.login.heading")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t("student.login.subheading")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">
                  {t("student.login.email")}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  required
                  autoComplete="email"
                  className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">
                  {t("student.login.password")}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setIsTyping(true)}
                    onBlur={() => setIsTyping(false)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className="w-full h-12 px-4 pl-11 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email || !password}
                className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? t("student.login.loading") : t("student.login.submit")}
              </button>

              <div className="text-center">
                <button type="button" onClick={() => setForgotOpen(true)}
                  className="text-xs text-primary font-semibold hover:underline">
                  {t("student.login.forgotPassword")}
                </button>
                <ContactAdminPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} />
              </div>
            </form>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              {t("student.login.newStudentPrompt")}{" "}
              <Link to="/student/register" className="text-primary font-semibold hover:underline">
                {t("student.login.createAccount")}
              </Link>
            </p>

            <Link
              to="/"
              className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              {t("student.login.backHome")}
            </Link>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentLogin;
