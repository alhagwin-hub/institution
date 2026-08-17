import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Star, Loader2, ArrowRight, MessageSquarePlus } from "lucide-react";
import { z } from "zod";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

const getSchema = (t: (k: string) => string) =>
  z.object({
    rating: z.number().int().min(1, t("student.testimonial.chooseRating")).max(5),
    comment: z.string().trim().min(10, t("student.testimonial.commentShort")).max(1000),
  });

const AddTestimonial = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user, loading } = useStudentAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate("/student/login", { replace: true });
  }, [user, loading, navigate]);

  const { data: profile } = useQuery({
    queryKey: ["student-profile", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, gender, enrolled_course_title")
        .eq("user_id", user!.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const schema = getSchema(t);
    const parsed = schema.safeParse({ rating, comment });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (!user) return;
    setSubmitting(true);
    const fallbackName = profile?.gender === "male" ? t("student.testimonial.fallbackMale") : t("student.testimonial.fallbackFemale");
    const { error } = await supabase.from("testimonials").insert({
      user_id: user.id,
      full_name: profile?.full_name || fallbackName,
      course_title: profile?.enrolled_course_title || null,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      status: "pending",
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("student.testimonial.submitSuccess"));
    navigate("/student/dashboard");
  };

  if (loading || !user) return null;

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col bg-muted/30">
        <TopBar />
        <Navbar />
        <div className="container py-10 flex-1 max-w-2xl">
          <Link
            to="/student/dashboard"
            className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1 mb-4"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            {t("student.testimonial.backDashboard")}
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-modern p-6 md:p-8"
          >
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center mb-5 mx-auto">
              <MessageSquarePlus className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl md:text-2xl font-black text-center text-card-foreground mb-2">
              {t("student.testimonial.heading")}
            </h1>
            <p className="text-muted-foreground text-xs text-center mb-7">
              {t("student.testimonial.subheading")}
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Rating */}
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2 text-center">
                  {t("student.testimonial.ratingLabel")}
                </label>
                <div className="flex items-center justify-center gap-1.5" dir="ltr">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(n)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-9 h-9 transition-colors ${
                          (hover || rating) >= n
                            ? "fill-accent text-accent"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                {rating > 0 && (
                  <p className="text-center text-xs text-muted-foreground mt-2">
                    {rating} {t("student.testimonial.ratingOutOf")}
                  </p>
                )}
              </div>

              {/* Comment */}
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">
                  {t("student.testimonial.commentLabel")}
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t("student.testimonial.commentPlaceholder")}
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={5}
                  className="input-base resize-none"
                />
                <p className="text-[10px] text-muted-foreground mt-1 text-left">
                  {comment.length} / 1000
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || rating === 0}
                className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {t("student.testimonial.submit")}
              </button>
            </form>
          </motion.div>
        </div>
        <Footer />
      </div>
    </PageTransition>
  );
};

export default AddTestimonial;
