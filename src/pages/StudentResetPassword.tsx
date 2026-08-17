import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Loader2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import { useLanguage } from "@/contexts/LanguageContext";

const getSchema = (t: (k: string) => string) =>
  z
    .object({
      password: z.string().min(6, t("student.reset.passwordShort")).max(72),
      confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, {
      message: t("student.reset.mismatch"),
      path: ["confirm"],
    });

const StudentResetPassword = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase places the recovery session in the URL hash; SDK handles it.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setReady(true);
      }
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const schema = getSchema(t);
    const parsed = schema.safeParse({ password, confirm });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("student.reset.success"));
    navigate("/student/dashboard", { replace: true });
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
              <Lock className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-black text-center text-card-foreground mb-1">
              {t("student.reset.title")}
            </h1>
            <p className="text-muted-foreground text-xs text-center mb-6">
              {t("student.reset.subtitle")}
            </p>
            {!ready ? (
              <p className="text-sm text-center text-muted-foreground p-6">
                {t("student.reset.verifying")}
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("student.reset.newPasswordPlaceholder")}
                  required
                  minLength={6}
                  maxLength={72}
                  autoComplete="new-password"
                  className="input-base"
                />
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={t("student.reset.confirmPasswordPlaceholder")}
                  required
                  minLength={6}
                  maxLength={72}
                  autoComplete="new-password"
                  className="input-base"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t("student.reset.submit")}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentResetPassword;
