import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ClipboardList, Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { supabase } from "@/integrations/supabase/client";
import { useCourses } from "@/hooks/useCoursesData";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import EnrollmentTermsDialog from "@/components/EnrollmentTermsDialog";
import TabbyPayButton from "@/components/TabbyPayButton";
import TabbySnippet from "@/components/TabbySnippet";

const initial = {
  full_name_ar: "",
  full_name_en: "",
  national_id: "",
  nationality: "",
  date_of_birth: "",
  education_level: "",
  phone: "",
  email: "",
  program_start_date: "",
};

const EnrollmentFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const autoTabby = searchParams.get("tabby") === "1";
  const { data: courses = [] } = useCourses();
  const course = courses.find((c) => c.id === id);
  const { user, loading: authLoading } = useStudentAuth();

  const [form, setForm] = useState(initial);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [tabbyLoading, setTabbyLoading] = useState(false);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const getTabbyRejectionMessage = (reason?: string) => {
    switch (reason) {
      case "not_available":
        return "نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى.";
      case "order_amount_too_high":
        return "قيمة الطلب تفوق الحد الأقصى المسموح به حاليًا مع تابي. يُرجى تخفيض قيمة السلة أو استخدام وسيلة دفع أخرى.";
      case "order_amount_too_low":
        return "قيمة الطلب أقل من الحد الأدنى المطلوب لاستخدام خدمة تابي. يُرجى زيادة قيمة الطلب أو استخدام وسيلة دفع أخرى.";
      default:
        return "تعذر بدء الدفع عبر تابي. حاول لاحقاً أو اختر طريقة أخرى.";
    }
  };

  const payWithTabby = useCallback(async (targetId?: string) => {
    const idToPay = targetId || enrollmentId;
    if (!idToPay) return;
    setTabbyLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("tabby-checkout", {
        body: { enrollment_id: idToPay },
      });
      if (error) {
        toast.error("تعذر بدء الدفع عبر تابي. حاول لاحقاً أو اختر طريقة أخرى.");
        return;
      }
      if (data?.rejection_reason) {
        toast.error(getTabbyRejectionMessage(data.rejection_reason));
        return;
      }
      if (!data?.web_url) {
        toast.error("تعذر بدء الدفع عبر تابي. حاول لاحقاً أو اختر طريقة أخرى.");
        return;
      }
      window.location.href = data.web_url;
    } catch {
      toast.error("تعذر الاتصال بخدمة تابي");
    } finally {
      setTabbyLoading(false);
    }
  }, [enrollmentId]);

  useEffect(() => {
    if (autoTabby && done && enrollmentId && !autoTriggered) {
      setAutoTriggered(true);
      payWithTabby(enrollmentId);
    }
  }, [autoTabby, done, enrollmentId, autoTriggered, payWithTabby]);

  const update = (k: keyof typeof initial, v: string) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      toast.error("يجب الإقرار بصحة البيانات");
      return;
    }
    if (!user) {
      toast.error("يجب تسجيل الدخول أولاً");
      navigate("/student/login");
      return;
    }
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setLoading(false);
      toast.error("انتهت جلستك، الرجاء تسجيل الدخول مجدداً");
      navigate("/student/login");
      return;
    }
    const { data, error } = await supabase.from("enrollment_forms").insert({
      ...form,
      date_of_birth: form.date_of_birth || null,
      program_start_date: form.program_start_date || null,
      agreed,
      user_id: user.id,
      course_id: course?.id ?? null,
      course_title: course?.title ?? null,
      payment_status: "pending",
    }).select("id").single();
    setLoading(false);
    if (error) {
      console.error("enrollment insert failed:", error);
      if (error.code === "42501" || /row-level security/i.test(error.message)) {
        toast.error("انتهت جلستك، سجّل الدخول مجدداً");
        navigate("/student/login");
      } else {
        toast.error(`تعذر حفظ الاستمارة: ${error.message}`);
      }
      return;
    }
    setEnrollmentId(data?.id ?? null);
    toast.success("تم حفظ الاستمارة");
    setDone(true);
  };

  const goPay = () => {
    if (course?.manual_payment_url) {
      window.open(course.manual_payment_url, "_blank", "noopener,noreferrer");
    } else {
      toast.info("سيتم التواصل معك لإتمام الدفع");
      navigate(`/courses/${id}`);
    }
  };


  const fields: { k: keyof typeof initial; label: string; type?: string }[] = [
    { k: "full_name_ar", label: "الاسم الرباعي بالعربية كما بالهوية" },
    { k: "full_name_en", label: "الاسم الرباعي بالإنجليزية كما بالهوية" },
    { k: "national_id", label: "رقم الهوية" },
    { k: "nationality", label: "الجنسية" },
    { k: "date_of_birth", label: "تاريخ الميلاد", type: "date" },
    { k: "education_level", label: "المؤهل الدراسي" },
    { k: "phone", label: "الجوال", type: "tel" },
    { k: "email", label: "البريد الإلكتروني", type: "email" },
    { k: "program_start_date", label: "تاريخ بداية البرنامج", type: "date" },
  ];

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />
        <section className="container py-10 flex-1">
          <Link
            to={`/courses/${id}`}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary mb-6"
          >
            <ArrowRight className="w-3.5 h-3.5" /> العودة لتفاصيل الدورة
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto card-modern p-6 md:p-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-black text-lg text-card-foreground">
                  استمارة التسجيل
                </h1>
                <p className="text-xs text-muted-foreground">
                  معهد بناء المستقبل المشرق العالي للتدريب
                </p>
              </div>
            </div>
            {course && (
              <p className="text-sm text-muted-foreground mb-6">
                البرنامج: <span className="font-bold text-card-foreground">{course.title}</span>
                {course.price && <> — الرسوم: <span className="font-bold text-primary">{course.price}</span></>}
              </p>
            )}
            {course?.price && <TabbySnippet price={course.price} variant="promo" source="cart" className="mb-6" />}

            {authLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : !user ? (
              <div className="text-center py-10">
                <h2 className="font-black text-lg mb-2">سجّل دخولك للمتابعة</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  يجب تسجيل الدخول لتعبئة استمارة التسجيل وحفظ بياناتك بأمان.
                </p>
                <Link
                  to="/student/login"
                  className="gradient-primary text-white px-7 py-3 rounded-xl font-bold text-sm hover:opacity-90 inline-flex items-center gap-2"
                >
                  تسجيل الدخول
                </Link>
              </div>
            ) : done ? (
              <div className="text-center py-10">
                <CheckCircle2 className="w-14 h-14 text-primary mx-auto mb-3" />
                <h2 className="font-black text-lg mb-2">تم استلام بياناتك بنجاح</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  يمكنك الآن إتمام عملية الدفع لاعتماد تسجيلك في الدورة.
                </p>
                <div className="flex flex-col md:flex-row items-start justify-center gap-3 w-full">
                  <div className="flex flex-col items-center gap-2 w-full md:w-auto md:min-w-[16rem]">
                    <TabbyPayButton
                      onClick={() => payWithTabby()}
                      loading={tabbyLoading}
                      disabled={!enrollmentId}
                      className="w-full"
                    />
                    <TabbySnippet price={course?.price} variant="card" className="w-full text-right" />
                  </div>
                  <button
                    onClick={goPay}
                    className="gradient-primary text-white px-7 py-3 rounded-xl font-bold text-sm hover:opacity-90 inline-flex items-center justify-center gap-2 w-full md:w-auto md:min-w-[16rem]"
                  >
                    متابعة الدفع <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {fields.map((f) => (
                    <div key={f.k} className={f.k === "full_name_ar" || f.k === "full_name_en" ? "md:col-span-2" : ""}>
                      <label className="block text-xs font-semibold text-card-foreground mb-1.5">
                        {f.label}
                      </label>
                      <input
                        required
                        type={f.type || "text"}
                        value={form[f.k]}
                        onChange={(e) => update(f.k, e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-2">
                  <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      أُقر بأن جميع البيانات المُدخلة صحيحة وأتحمل المسؤولية كاملةً عن صحتها،
                      وأوافق على شروط وأحكام التسجيل في المعهد.
                    </span>
                  </label>
                  <div className="shrink-0">
                    <EnrollmentTermsDialog />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-primary text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  حفظ والمتابعة للدفع
                </button>
              </form>
            )}
          </motion.div>
        </section>
        <Footer />
      </div>
    </PageTransition>
  );
};

export default EnrollmentFormPage;