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

const schema = z.object({
  fullName: z.string().trim().min(2, "الاسم قصير جداً").max(100),
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,20}$/, "رقم جوال غير صحيح"),
  email: z.string().trim().email("بريد إلكتروني غير صحيح").max(255),
  password: z.string().min(6, "كلمة السر 6 أحرف على الأقل").max(72),
  gender: z.union([z.literal("male"), z.literal("female")], { message: "اختر/ـي الجنس" }),
  userType: z.union([z.literal("visitor"), z.literal("student")], { message: "اختر/ـي النوع" }),
  courseId: z.string().min(1, "اختر/ـي الدورة أو الدبلوم"),
});

const StudentRegister = () => {
  const navigate = useNavigate();
  const { data: courses = [] } = useCourses();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [userType, setUserType] = useState<"visitor" | "student" | "">("");
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ fullName, phone, email, password, gender, userType, courseId });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    const selectedCourse = courses.find((c) => c.id === parsed.data.courseId);
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/student/thanks`,
        data: {
          full_name: parsed.data.fullName,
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
      toast.error(error.message.includes("already") ? "هذا البريد مسجل مسبقاً" : error.message);
      return;
    }
    toast.success("تم إنشاء حسابك بنجاح");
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
              طالب جديد أو زائر
            </h1>
            <p className="text-muted-foreground text-xs text-center mb-6">
              أنشئ حسابك للوصول لحسابك واستكشاف الدورات
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="الاسم الكامل"
                required
                maxLength={100}
                className="input-base"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="رقم الجوال"
                required
                maxLength={20}
                className="input-base"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="البريد الإلكتروني"
                required
                maxLength={255}
                autoComplete="email"
                className="input-base"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="كلمة السر (6 أحرف على الأقل)"
                required
                minLength={6}
                maxLength={72}
                autoComplete="new-password"
                className="input-base"
              />

              {/* Gender */}
              <div>
                <label className="text-xs font-semibold text-foreground block mb-2">الجنس</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { v: "male", label: "ذكر" },
                    { v: "female", label: "أنثى" },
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
                  <label className="text-xs font-semibold text-foreground block mb-2">النوع</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { v: "visitor", label: gender === "female" ? "زائرة" : "زائر" },
                      { v: "student", label: gender === "female" ? "طالبة" : "طالب" },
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
                  الدورة أو الدبلوم
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                  className="input-base"
                >
                  <option value="">اختر/ـي الدورة أو الدبلوم</option>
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
                إنشاء حساب
              </button>
            </form>
            <p className="mt-5 text-center text-xs text-muted-foreground">
              لديكِ حساب بالفعل؟{" "}
              <Link to="/student/login" className="text-primary font-semibold hover:underline">
                تسجيل الدخول
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default StudentRegister;
