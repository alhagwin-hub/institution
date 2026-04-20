import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { LogIn, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import { useStudentAuth } from "@/contexts/StudentAuthContext";

const StudentLogin = () => {
  const navigate = useNavigate();
  const { user } = useStudentAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate("/student/dashboard", { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message.includes("Invalid") ? "البريد أو كلمة السر غير صحيحة" : error.message);
      return;
    }
    toast.success("تم تسجيل الدخول");
    navigate("/student/dashboard", { replace: true });
  };

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4 bg-muted/30 relative overflow-hidden">
          {/* Animated background shapes */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <motion.div
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full gradient-primary opacity-20 blur-3xl"
              animate={{ y: [0, 30, 0], x: [0, -20, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-accent opacity-20 blur-3xl"
              animate={{ y: [0, -40, 0], x: [0, 30, 0], scale: [1, 1.15, 1] }}
              transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute top-1/3 left-1/4 w-40 h-40 rounded-3xl gradient-primary opacity-10 blur-2xl"
              animate={{ rotate: [0, 180, 360], y: [0, 20, 0] }}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
              className="absolute top-10 left-10 w-16 h-16 rounded-2xl border-2 border-primary/30"
              animate={{ rotate: [0, 360], y: [0, -15, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute bottom-16 right-12 w-12 h-12 rounded-full border-2 border-accent/40"
              animate={{ y: [0, 20, 0], scale: [1, 1.2, 1] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-modern p-8 w-full max-w-md relative z-10 backdrop-blur-sm"
          >
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mb-5 mx-auto">
              <LogIn className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-black text-center text-card-foreground mb-1">
              تسجيل الدخول
            </h1>
            <p className="text-muted-foreground text-xs text-center mb-6">
              ادخل للوصول لحسابك
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="البريد الإلكتروني"
                required
                autoComplete="email"
                className="input-base"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="كلمة السر"
                required
                autoComplete="current-password"
                className="input-base"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                دخول
              </button>
              <div className="text-center">
                <Link
                  to="/student/forgot-password"
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  نسيت كلمة السر؟
                </Link>
              </div>
            </form>
            <p className="mt-5 text-center text-xs text-muted-foreground">
              طالب جديد أو زائر؟{" "}
              <Link to="/student/register" className="text-primary font-semibold hover:underline">
                إنشاء حساب
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentLogin;
