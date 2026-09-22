import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, Home, Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { isCurrentUserAdmin } from "@/lib/adminAuth";
import { getCurrentUserRoles } from "@/lib/roles";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";
import { AnimatedCharacters } from "@/components/ui/animated-characters-login";

const ADMIN_EMAIL_DOMAIN = "admin.local";

const AdminLogin = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const navigate = useNavigate();

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = forgotEmail.trim().toLowerCase();
    if (!email.includes("@") || email.endsWith(`@${ADMIN_EMAIL_DOMAIN}`)) {
      toast.error("هذا الحساب مسجل باسم مستخدم بدون بريد إلكتروني — تواصل مع إدارة المعهد لإعادة تعيين كلمة المرور.");
      return;
    }
    setForgotLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/student/reset-password`,
    });
    setForgotLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setForgotSent(true);
    toast.success("تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const cleanUser = username.trim().toLowerCase();
    const email = cleanUser.includes("@") ? cleanUser : `${cleanUser}@${ADMIN_EMAIL_DOMAIN}`;

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      toast.error("بيانات الدخول غير صحيحة");
      setPassword("");
      setIsLoading(false);
      return;
    }

    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) {
      const roles = await getCurrentUserRoles();
      if (roles.includes("trainer")) {
        toast.success("تم تسجيل الدخول بنجاح");
        navigate("/trainer");
        setIsLoading(false);
        return;
      }
      await supabase.auth.signOut();
      toast.error("هذا الحساب لا يملك صلاحيات الإدارة");
      setIsLoading(false);
      return;
    }

    toast.success("تم تسجيل الدخول بنجاح");
    navigate("/admin");
    setIsLoading(false);
  };

  return (
    <PageTransition>
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background overflow-hidden" dir="ltr">
        {/* Left: animated characters */}
        <div className="hidden lg:flex relative items-end justify-center bg-gradient-to-br from-muted/40 via-background to-muted/30 overflow-hidden">
          <div className="absolute top-8 left-8 flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <span className="font-black text-foreground">لوحة الإدارة</span>
          </div>

          <AnimatedCharacters
            isTyping={isTyping}
            isPasswordVisible={showPassword}
            passwordLength={password.length}
          />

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
            <div className="lg:hidden flex items-center gap-2 justify-center mb-8">
              <div className="w-11 h-11 rounded-2xl gradient-primary flex items-center justify-center">
                <Lock className="w-6 h-6 text-white" />
              </div>
              <span className="font-black text-lg text-foreground">لوحة الإدارة</span>
            </div>

            <div className="text-center lg:text-right mb-8">
              <h1 className="text-2xl md:text-3xl font-black text-foreground mb-2">
                مرحباً بعودتك
              </h1>
              <p className="text-sm text-muted-foreground">
                أدخل بيانات الإدارة للوصول للوحة التحكم
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">
                  اسم المستخدم
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  required
                  autoComplete="username"
                  className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">
                  كلمة السر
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
                    dir="ltr"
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
                disabled={isLoading || !password || !username}
                className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isLoading ? "جاري الدخول..." : "دخول"}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setForgotOpen((v) => !v)}
                  className="text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
            </form>

            {forgotOpen && (
              <form onSubmit={handleForgot} className="mt-4 p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                {forgotSent ? (
                  <p className="text-xs text-card-foreground leading-relaxed">
                    أرسلنا رابط إعادة تعيين كلمة المرور إلى <span className="font-bold">{forgotEmail}</span>. افتح بريدك واتبع الرابط لتعيين كلمة مرور جديدة.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      أدخل بريدك الإلكتروني المسجل وسنرسل لك رابط إعادة التعيين. الحسابات المسجلة باسم مستخدم فقط تُعاد كلمات مرورها عن طريق الإدارة.
                    </p>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="name@email.com"
                      required
                      autoComplete="email"
                      className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      dir="ltr"
                    />
                    <button
                      type="submit"
                      disabled={forgotLoading || !forgotEmail.trim()}
                      className="w-full gradient-primary text-white font-bold py-2.5 rounded-xl text-xs hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {forgotLoading ? "جاري الإرسال..." : "إرسال رابط الاستعادة"}
                    </button>
                  </>
                )}
              </form>
            )}

            <Link
              to="/"
              className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              العودة للصفحة الرئيسية
            </Link>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default AdminLogin;
