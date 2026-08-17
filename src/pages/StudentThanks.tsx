import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, BookOpen, MessageSquarePlus, Home } from "lucide-react";
import PageTransition from "@/components/PageTransition";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

const StudentThanks = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user, loading } = useStudentAuth();

  useEffect(() => {
    if (!loading && !user) navigate("/", { replace: true });
  }, [user, loading, navigate]);

  if (loading || !user) return null;

  return (
    <PageTransition>
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card-modern p-8 md:p-10 w-full max-w-lg text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
            className="w-20 h-20 rounded-full bg-green-100 mx-auto flex items-center justify-center mb-5"
          >
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </motion.div>
          <h1 className="text-2xl md:text-3xl font-black text-foreground mb-3">
            {t("student.thanks.title")}
          </h1>
          <p className="text-muted-foreground text-sm mb-8 leading-relaxed">
            {t("student.thanks.message")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity"
            >
              <BookOpen className="w-4 h-4" /> {t("student.thanks.browseCourses")}
            </Link>
            <Link
              to="/student/testimonial"
              className="inline-flex items-center justify-center gap-2 border border-border bg-background text-foreground font-bold py-3 rounded-xl text-sm hover:bg-muted transition-colors"
            >
              <MessageSquarePlus className="w-4 h-4" /> {t("student.thanks.addReview")}
            </Link>
          </div>
          <Link
            to="/student/dashboard"
            className="mt-5 inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            {t("student.thanks.goDashboard")}
          </Link>
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default StudentThanks;
