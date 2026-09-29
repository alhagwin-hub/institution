import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { GraduationCap, Loader2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import PageTransition from "@/components/PageTransition";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import { useCourses } from "@/hooks/useCoursesData";
import { useLanguage } from "@/contexts/LanguageContext";

const getSchema = (t: (k: string) => string) => z.object({
  fullNameAr: z.string().trim().max(100)
    .refine((value) => value.split(/\s+/).filter(Boolean).length >= 3 && /^[ء-ي\sـ-]+$/.test(value), t("student.register.nameArInvalid")),
  fullNameEn: z.string().trim().max(100)
    .refine((value) => value.split(/\s+/).filter(Boolean).length >= 3 && /^[A-Za-z\s'-]+$/.test(value), t("student.register.nameEnInvalid")),
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,20}$/, t("student.register.phoneInvalid")),
  email: z.string().trim().email(t("student.register.emailInvalid")).max(255),
  password: z.string().min(8, t("student.register.passwordShort")).max(72),
  gender: z.union([z.literal("male"), z.literal("female")], { message: t("student.register.chooseGender") }),
  userType: z.union([z.literal("visitor"), z.literal("student")], { message: t("student.register.chooseType") }),
  courseId: z.string().min(1, t("student.register.chooseCourse")),
});

const StudentRegister = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { data: courses = [] } = useCourses();
  const [fullNameAr, setFullNameAr] = useState("");
  const [fullNameEn, setFullNameEn] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [userType, setUserType] = useState<"visitor" | "student" | "">("");
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const resend = async () => {
    if (!pendingEmail) return;
    const { error } = await supabase.auth.resend({
      type: "signup", email: pendingEmail,
      options: { emailRedirectTo: `${window.location.origin}/student/thanks` },
    });
    if (error) toast.error(ar ? "تعذر إعادة الإرسال، حاولي بعد دقيقة" : "Could not resend, try again in a minute");
    else toast.success(ar ? "تم إرسال رسالة التأكيد مرة أخرى" : "Confirmation email sent again");
  };

  if (pendingEmail) {
    return (
      <PageTransition>
        <div className="min-h-screen flex flex-col">
          <TopBar />
          <Navbar />
          <div className="flex-1 flex items-center justify-center p-4 bg-muted/30">
            <div className="card-modern p-8 w-full max-w-md text-center space-y-4">
              <h1 className="text-xl font-black text-card-foreground">
                {ar ? "تبقّى خطوة واحدة: أكّدي بريدك" : "One last step: confirm your email"}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {ar
                  ? `أرسلنا رابط تأكيد إلى ${pendingEmail}. افتحي الرسالة واضغطي الرابط، ثم سجّلي الدخول. تحققي من مجلد الرسائل غير المرغوبة.`
                  : `We sent a confirmation link to ${pendingEmail}. Open it, then log in. Check your spam folder too.`}
              </p>
              <button onClick={resend} className="w-full border border-border py-3 rounded-xl text-sm font-bold hover:bg-muted">
                {ar ? "إعادة إرسال رسالة التأكيد" : "Resend confirmation email"}
              </button>
              <Link to="/student/login" className="block text-primary text-sm font-semibold hover:underline">
                {t("student.register.login")}
              </Link>
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const schema = getSchema(t);
    const parsed = schema.safeParse({ fullNameAr, fullNameEn, phone, email, password, gender, userType, courseId });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    const selectedCourse = courses.find((c) => c.id === parsed.data.courseId);
    setLoading(true);
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/student/thanks`,
        data: {
          full_name: parsed.data.fullNameAr,
          full_name_ar: parsed.data.fullNameAr,
          full_name_en: parsed.data.fullNameEn,
          phone: parsed.data.phone,
          gender: parsed.data.gender,
          user_type: parsed.data.userType,
          enrolled_course_id: parsed.data.courseId,
          enrolled_course_title: selectedCourse?.title ?? "",
        },
      },
    });
    setLoading(false);
    if (error) {
      const m = (error.message || "").toLowerCase();
      let msg = error.message;
      if (m.includes("already") || m.includes("registered")) msg = t("student.register.emailTaken");
      else if (m.includes("weak") || m.includes("pwned") || m.includes("easy to guess")) msg = t("student.register.weakPassword");
      else if (m.includes("invalid") && m.includes("email")) msg = t("student.register.invalidEmail");
      else if (m.includes("rate limit") || m.includes("too many")) msg = t("student.register.rateLimit");
      toast.error(msg);
      return;
    }
    if (!signUpData.session) {
      setPendingEmail(parsed.data.email);
      return;
    }
    toast.success(t("student.register.success"));
    navigate("/student/thanks", { replace: true });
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
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-xl font-black text-center text-card-foreground mb-1">
              {t("student.register.heading")}
            </h1>
            <p className="text-muted-foreground text-xs text-center mb-6">
              {t("student.register.subheading")}
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                placeholder={t("student.register.fullNameArPlaceholder")}
                required
                maxLength={100}
                dir="rtl"
                className="input-base"
              />
              <input
                type="text"
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                placeholder={t("student.register.fullNameEnPlaceholder")}
                required
                maxLength={100}
                dir="ltr"
                className="input-base"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t("student.register.phonePlaceholder")}
                required
                maxLength={20}
                className="input-base"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("student.register.emailPlaceholder")}
                required
                maxLength={255}
                autoComplete="email"
                className="input-base"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("student.register.passwordPlaceholder")}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                className="input-base"
              />

              {/* Gender */}
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">{t("student.register.genderLabel")}</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { v: "male", label: t("student.register.male") },
                    { v: "female", label: t("student.register.female") },
                  ].map((g) => (
                    <button
                      key={g.v}
                      type="button"
                      onClick={() => setGender(g.v as "male" | "female")}
                      className={`py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                        gender === g.v
                          ? "gradient-primary text-white border-transparent"
                          : "border-border text-foreground hover:bg-muted"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* User Type - appears after gender is selected */}
              {gender && (
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-2">{t("student.register.typeLabel")}</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { v: "visitor", label: gender === "female" ? t("student.register.visitorFemale") : t("student.register.visitorMale") },
                      { v: "student", label: gender === "female" ? t("student.register.studentFemale") : t("student.register.studentMale") },
                    ].map((t) => (
                      <button
                        key={t.v}
                        type="button"
                        onClick={() => setUserType(t.v as "visitor" | "student")}
                        className={`py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                          userType === t.v
                            ? "gradient-primary text-white border-transparent"
                            : "border-border text-foreground hover:bg-muted"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Course / Diploma */}
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">
                  {t("student.register.courseLabel")}
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                  className="input-base"
                >
                  <option value="">{t("student.register.coursePlaceholder")}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full gradient-primary text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {t("student.register.submit")}
              </button>
            </form>
            <p className="mt-5 text-center text-xs text-muted-foreground">
              {t("student.register.haveAccount")}{" "}
              <Link to="/student/login" className="text-primary font-semibold hover:underline">
                {t("student.register.login")}
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentRegister;
