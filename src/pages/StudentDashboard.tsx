import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { BookOpen, MessageSquarePlus, LogOut, GraduationCap, Star, Clock, CheckCircle2, Keyboard, Bell } from "lucide-react";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import StudentSections from "@/components/student/StudentSections";
import StudentQuizzes from "@/components/student/StudentQuizzes";
import StudentAssignments from "@/components/student/StudentAssignments";
import StudentPoints from "@/components/student/StudentPoints";
import StudentProfileGate from "@/components/student/StudentProfileGate";
import StudentGrades from "@/components/student/StudentGrades";
import StudentContent from "@/components/student/StudentContent";
import StudentRecordings from "@/components/student/StudentRecordings";
import StudentAssistant, { StudentSupportCard } from "@/components/student/StudentAssistant";
import { getCurrentUserRoles } from "@/lib/roles";
import ProfileEditor from "@/components/account/ProfileEditor";
import NotificationCenter from "@/components/notifications/NotificationCenter";
import { Button } from "@/components/ui/button";

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { t: translate } = useLanguage();
  const { user, loading, signOut } = useStudentAuth();
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate("/student/login", { replace: true });
  }, [user, loading, navigate]);

  const { data: myRoles } = useQuery({
    queryKey: ["my-roles", user?.id],
    queryFn: () => getCurrentUserRoles(),
    enabled: !!user,
    refetchOnWindowFocus: true,
  });
  const isTrainer = (myRoles || []).includes("trainer");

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

  const { data: paidEnrollments } = useQuery({
    queryKey: ["student-paid-enrollments", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollment_forms")
        .select("*")
        .eq("user_id", user!.id)
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handleSignOut = async () => {
    await signOut();
    toast.success(translate("student.dashboard.signOutSuccess"));
    navigate("/", { replace: true });
  };

  if (loading || !user) return null;

  const isFemale = profile?.gender === "female";
  const t = {
    welcome: isFemale ? translate("student.dashboard.welcomeFemale") : translate("student.dashboard.welcomeMale"),
    guest: isFemale ? translate("student.dashboard.guestFemale") : translate("student.dashboard.guestMale"),
    browseTitle: isFemale ? translate("student.dashboard.browseTitleFemale") : translate("student.dashboard.browseTitleMale"),
    browseDesc: isFemale ? translate("student.dashboard.browseDescFemale") : translate("student.dashboard.browseDescMale"),
    addReviewTitle: isFemale ? translate("student.dashboard.addReviewTitleFemale") : translate("student.dashboard.addReviewTitleMale"),
    addReviewDesc: isFemale ? translate("student.dashboard.addReviewDescFemale") : translate("student.dashboard.addReviewDescMale"),
    interestsTitle: isFemale ? translate("student.dashboard.interestsTitleFemale") : translate("student.dashboard.interestsTitleMale"),
    noInterests: isFemale ? translate("student.dashboard.noInterestsFemale") : translate("student.dashboard.noInterestsMale"),
    browseLink: isFemale ? translate("student.dashboard.browseLinkFemale") : translate("student.dashboard.browseLinkMale"),
    myReviews: translate("student.dashboard.myReviews"),
    noReviews: isFemale ? translate("student.dashboard.noReviewsFemale") : translate("student.dashboard.noReviewsMale"),
    addReviewNow: isFemale ? translate("student.dashboard.addReviewNowFemale") : translate("student.dashboard.addReviewNowMale"),
  };

  const statusLabel: Record<string, string> = {
    new: translate("student.dashboard.status.new"),
    contacted: translate("student.dashboard.status.contacted"),
    enrolled: translate("student.dashboard.status.enrolled"),
    cancelled: translate("student.dashboard.status.cancelled"),
    pending: translate("student.dashboard.status.pending"),
    approved: translate("student.dashboard.status.approved"),
    rejected: translate("student.dashboard.status.rejected"),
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

  const visibleInterests = ((interests as any[]) || []).filter(
    (it) => it.status !== "cancelled" && it.status !== "rejected" && it.status !== "failed",
  );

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
                <p className="text-xs text-muted-foreground">{t.welcome}</p>
                <h1 className="text-xl md:text-2xl font-black text-card-foreground">
                  {profile?.full_name || t.guest}
                </h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {profile?.gender && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-primary/10 text-primary">
                      {profile.gender === "female" ? translate("student.dashboard.female") : translate("student.dashboard.male")}
                    </span>
                  )}
                  {profile?.user_type && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-accent/10 text-accent">
                      {profile.user_type === "student" ? translate("student.dashboard.studentType") : translate("student.dashboard.visitorType")}
                    </span>
                  )}
                  {profile?.enrolled_course_title && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-primary/10 text-primary">
                      البرنامج: {profile.enrolled_course_title}
                    </span>
                  )}
                  {profile?.phone && (
                    <p className="text-xs text-muted-foreground">{profile.phone}</p>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
            <ProfileEditor userId={user.id} />
            <Button
              type="button"
              variant={showNotifications ? "default" : "outline"}
              size="sm"
              className="gap-2"
              onClick={() => setShowNotifications((current) => !current)}
              aria-expanded={showNotifications}
              aria-controls="student-notifications"
            >
              <Bell className="w-4 h-4" />
              الإشعارات
            </Button>
            {isTrainer && (
              <Link
                to="/trainer"
                className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl gradient-primary text-white"
              >
                <GraduationCap className="w-4 h-4" />
                {translate("trainer.dashboard.open") === "trainer.dashboard.open" ? "لوحة المدرب/ة" : translate("trainer.dashboard.open")}
              </Link>
            )}
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors"
            >
              <LogOut className="w-4 h-4" />
              {translate("student.dashboard.signOut")}
            </button>
            </div>
          </motion.div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Link to="/typing" className="card-modern p-6 hover:shadow-lg transition-shadow group">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Keyboard className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold text-card-foreground mb-1">التدريب على الطباعة</h3>
              <p className="text-xs text-muted-foreground">تمرّن وقِس سرعتك ودقتك وعدد أخطائك.</p>
            </Link>
            <Link
              to="/courses"
              className="card-modern p-6 hover:shadow-lg transition-shadow group"
            >
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-card-foreground mb-1">{t.browseTitle}</h3>
              <p className="text-xs text-muted-foreground">{t.browseDesc}</p>
            </Link>
            <Link
              to="/student/testimonial"
              className="card-modern p-6 hover:shadow-lg transition-shadow group"
            >
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <MessageSquarePlus className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-card-foreground mb-1">{t.addReviewTitle}</h3>
              <p className="text-xs text-muted-foreground">{t.addReviewDesc}</p>
            </Link>
          </div>

          <StudentProfileGate profile={profile as never} />

          {user && showNotifications && (
            <div id="student-notifications" className="mb-8">
              <NotificationCenter role="student" userId={user.id} />
            </div>
          )}

          {user && <StudentSections userId={user.id} />}

          {user && <StudentQuizzes userId={user.id} />}

          {user && <StudentQuizzes userId={user.id} kind="assignment" />}
          {user && <StudentAssignments userId={user.id} />}
          {user && <StudentPoints userId={user.id} />}

          {user && <StudentGrades userId={user.id} />}

          {user && <StudentContent userId={user.id} />}

          {user && <StudentRecordings userId={user.id} />}

          {user && <StudentSupportCard />}

          {user && <StudentAssistant />}

          {/* Paid / completed courses */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-foreground mb-3">
              {translate("student.dashboard.paidCoursesTitle")}
            </h2>
            {paidEnrollments && paidEnrollments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {paidEnrollments.map((e: any) => (
                  <div key={e.id} className="card-modern p-4 flex gap-3 items-center">
                    <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-card-foreground line-clamp-1">
                        {e.course_title || translate("student.dashboard.defaultCourse")}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-green-100 text-green-700">
                          {translate("student.dashboard.paidBadge")}
                        </span>
                        {e.paid_amount && (
                          <span className="text-[10px] text-muted-foreground">
                            {translate("student.dashboard.amountPaid")}: {e.paid_amount} {translate("student.dashboard.riyal")}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(e.created_at).toLocaleDateString("ar")}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card-modern p-6 text-center text-sm text-muted-foreground">
                {translate("student.dashboard.noPaidCourses")}
              </div>
            )}
          </div>

          {/* My course interests */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-foreground mb-3">{t.interestsTitle}</h2>
            {visibleInterests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleInterests.map((it: any) => (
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
                        {it.courses?.title || translate("student.dashboard.defaultCourse")}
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
                {t.noInterests} <Link to="/courses" className="text-primary font-semibold">{t.browseLink}</Link>
              </div>
            )}
          </div>

          {/* My testimonials */}
          <div>
            <h2 className="text-lg font-bold text-foreground mb-3">{t.myReviews}</h2>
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
                {t.noReviews} <Link to="/student/testimonial" className="text-primary font-semibold">{t.addReviewNow}</Link>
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
