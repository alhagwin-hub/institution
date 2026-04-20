import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { BookOpen, MessageSquarePlus, LogOut, GraduationCap, Star, Clock } from "lucide-react";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user, loading, signOut } = useStudentAuth();

  useEffect(() => {
    if (!loading && !user) navigate("/student/login", { replace: true });
  }, [user, loading, navigate]);

  const { data: profile } = useQuery({
    queryKey: ["student-profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: interests } = useQuery({
    queryKey: ["student-interests", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_interests")
        .select("*, courses(title, image_url)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: testimonials } = useQuery({
    queryKey: ["student-testimonials", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handleSignOut = async () => {
    await signOut();
    toast.success("تم تسجيل الخروج");
    navigate("/", { replace: true });
  };

  if (loading || !user) return null;

  const isFemale = profile?.gender === "female";
  const t = {
    welcome: isFemale ? "مرحباً بكِ" : "مرحباً بك",
    guest: isFemale ? "الزائرة" : "الزائر",
    browseTitle: isFemale ? "تصفحي الدورات" : "تصفح الدورات",
    browseDesc: isFemale ? "سجلي اهتمامك بأي دورة تناسبك" : "سجل اهتمامك بأي دورة تناسبك",
    addReviewTitle: isFemale ? "أضيفي رأيك" : "أضف رأيك",
    addReviewDesc: isFemale ? "شاركي تجربتك مع المعهد بتقييم وتعليق" : "شارك تجربتك مع المعهد بتقييم وتعليق",
    interestsTitle: isFemale ? "الدورات التي تهمكِ" : "الدورات التي تهمك",
    noInterests: isFemale ? "لم تسجلي اهتماماً بأي دورة بعد." : "لم تسجل اهتماماً بأي دورة بعد.",
    browseLink: isFemale ? "تصفحي الدورات" : "تصفح الدورات",
    myReviews: isFemale ? "آرائي" : "آرائي",
    noReviews: isFemale ? "لم تضيفي رأياً بعد." : "لم تضف رأياً بعد.",
    addReviewNow: isFemale ? "أضيفي رأيك الآن" : "أضف رأيك الآن",
  };

  const statusLabel: Record<string, string> = {
    new: "جديد",
    contacted: "تم التواصل",
    enrolled: "مسجل",
    cancelled: "ملغي",
    pending: "قيد المراجعة",
    approved: "منشور",
    rejected: "مرفوض",
  };

  const statusColor: Record<string, string> = {
    new: "bg-blue-100 text-blue-700",
    contacted: "bg-yellow-100 text-yellow-700",
    enrolled: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col bg-muted/30">
        <TopBar />
        <Navbar />

        <div className="container py-10 flex-1">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-modern p-6 md:p-8 mb-6 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shrink-0">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">مرحباً بك</p>
                <h1 className="text-xl md:text-2xl font-black text-card-foreground">
                  {profile?.full_name || "الزائر/ـة"}
                </h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {profile?.gender && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-primary/10 text-primary">
                      {profile.gender === "female" ? "أنثى" : "ذكر"}
                    </span>
                  )}
                  {profile?.user_type && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-accent/10 text-accent">
                      {profile.user_type === "student" ? "طالب/ـة" : "زائر/ـة"}
                    </span>
                  )}
                  {profile?.phone && (
                    <p className="text-xs text-muted-foreground">{profile.phone}</p>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors"
            >
              <LogOut className="w-4 h-4" />
              تسجيل خروج
            </button>
          </motion.div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <Link
              to="/courses"
              className="card-modern p-6 hover:shadow-lg transition-shadow group"
            >
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-card-foreground mb-1">تصفحي الدورات</h3>
              <p className="text-xs text-muted-foreground">سجلي اهتمامك بأي دورة تناسبك</p>
            </Link>
            <Link
              to="/student/testimonial"
              className="card-modern p-6 hover:shadow-lg transition-shadow group"
            >
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <MessageSquarePlus className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-card-foreground mb-1">أضيفي رأيك</h3>
              <p className="text-xs text-muted-foreground">شاركي تجربتك مع المعهد بتقييم وتعليق</p>
            </Link>
          </div>

          {/* My course interests */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-foreground mb-3">الدورات التي تهمك</h2>
            {interests && interests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {interests.map((it: any) => (
                  <div key={it.id} className="card-modern p-4 flex gap-3 items-center">
                    {it.courses?.image_url && (
                      <img
                        src={it.courses.image_url}
                        alt=""
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-card-foreground line-clamp-1">
                        {it.courses?.title || "دورة"}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusColor[it.status]}`}>
                          {statusLabel[it.status]}
                        </span>
                        <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(it.created_at).toLocaleDateString("ar")}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card-modern p-6 text-center text-sm text-muted-foreground">
                لم تسجلي اهتماماً بأي دورة بعد. <Link to="/courses" className="text-primary font-semibold">تصفحي الدورات</Link>
              </div>
            )}
          </div>

          {/* My testimonials */}
          <div>
            <h2 className="text-lg font-bold text-foreground mb-3">آرائي</h2>
            {testimonials && testimonials.length > 0 ? (
              <div className="space-y-3">
                {testimonials.map((t: any) => (
                  <div key={t.id} className="card-modern p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < t.rating ? "fill-accent text-accent" : "text-muted"}`}
                          />
                        ))}
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusColor[t.status]}`}>
                        {statusLabel[t.status]}
                      </span>
                    </div>
                    <p className="text-sm text-card-foreground">{t.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card-modern p-6 text-center text-sm text-muted-foreground">
                لم تضيفي رأياً بعد. <Link to="/student/testimonial" className="text-primary font-semibold">أضيفي رأيك الآن</Link>
              </div>
            )}
          </div>
        </div>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default StudentDashboard;
