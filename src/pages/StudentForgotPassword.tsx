import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { KeyRound, Loader2, ArrowRight } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import { useLanguage } from "@/contexts/LanguageContext";

const getSchema = (t: (k: string) => string) =>
  z.object({
    email: z.string().trim().email(t("student.forgot.emailInvalid")).max(255),
  });

const StudentForgotPassword = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const schema = getSchema(t);
    const parsed = schema.safeParse({ email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/student/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    toast.success(t("student.forgot.linkSent"));
  };

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-4 bg-muted/30">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-modern p-8 w-full max-w-md"
          >
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mb-5 mx-auto">
              <KeyRound className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-black text-center text-card-foreground mb-1">
              {t("student.forgot.title")}
            </h1>
            <p className="text-muted-foreground text-xs text-center mb-6">
              {t("student.forgot.subtitle")}
            </p>
            {sent ? (
              <div className="text-center space-y-4">
                <p className="text-sm text-card-foreground bg-muted/50 p-4 rounded-xl">
                  {t("student.forgot.checkEmailPrefix")} <span className="font-bold">{email}</span> {t("student.forgot.checkEmailSuffix")}
                </p>
                <Link
                  to="/student/login"
                  className="inline-flex items-center gap-1 text-primary font-semibold text-sm hover:underline"
                >
                  <ArrowRight className="w-4 h-4" />
                  {t("student.forgot.backLogin")}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("student.forgot.emailPlaceholder")}
                  required
                  autoComplete="email"
                  className="input-base"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t("student.forgot.submit")}
                </button>
                <div className="text-center pt-2">
                  <Link
                    to="/student/login"
                    className="text-xs text-muted-foreground hover:text-primary"
                  >
                    {t("student.forgot.backLogin")}
                  </Link>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentForgotPassword;
