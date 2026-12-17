import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ClipboardList, Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { useCategories, useCourses } from "@/hooks/useCoursesData";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { EnrollmentTermsAgreementDialog } from "@/components/EnrollmentTermsDialog";
import DiplomaFormAgreementDialog from "@/components/DiplomaFormAgreementDialog";
import TabbyPayButton from "@/components/TabbyPayButton";
import TabbySnippet from "@/components/TabbySnippet";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { z } from "zod";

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
  const coursesQuery = useCourses();
  const categoriesQuery = useCategories();
  const courses = coursesQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const course = courses.find((c) => c.id === id);
  const categoryName = categories.find((category) => category.id === course?.category_id)?.name;
  const diplomaRequired = categoryName === "دبلومات";
  // Only a category that actually loaded can exempt a course from the diploma form.
  const courseInfoReady = !id || (coursesQuery.isSuccess && (!course?.category_id || categoriesQuery.isSuccess));
  const ensureCourseInfo = () => {
    if (courseInfoReady) return true;
    toast.error(t("enroll.err.courseInfoLoading"));
    if (coursesQuery.isError) void coursesQuery.refetch();
    if (categoriesQuery.isError) void categoriesQuery.refetch();
    return false;
  };
  const { user, loading: authLoading } = useStudentAuth();
  const { t, lang } = useLanguage();

  const [form, setForm] = useState(initial);
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [diplomaFormOpen, setDiplomaFormOpen] = useState(false);
  const [diplomaFormAgreed, setDiplomaFormAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [tabbyLoading, setTabbyLoading] = useState(false);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const getTabbyRejectionMessage = (reason?: string) => {
    switch (reason) {
      case "not_available":
        return t("enroll.tabby.rejection.not_available");
      case "order_amount_too_high":
      case "not_enough_limit":
        return t("enroll.tabby.rejection.order_amount_too_high");
      case "order_amount_too_low":
        return t("enroll.tabby.rejection.order_amount_too_low");
      default:
        return t("enroll.tabby.rejection.default");
    }
  };

  const payWithTabby = useCallback(async (targetId?: string) => {
    const idToPay = targetId || enrollmentId;
    if (!idToPay) return;
    setTabbyLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("tabby-checkout", {
        body: { enrollment_id: idToPay, lang },
      });
      if (error) {
        toast.error(t("enroll.tabby.rejection.default"));
        return;
      }
      if (data?.rejection_reason) {
        toast.error(getTabbyRejectionMessage(data.rejection_reason));
        return;
      }
      if (!data?.web_url) {
        toast.error(t("enroll.tabby.rejection.default"));
        return;
      }
      window.location.href = data.web_url;
    } catch {
      toast.error(t("enroll.tabby.connectError"));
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

  const allFieldsFilled = Object.values(form).every((v) => v.trim() !== "");

  const namesAreValid = () => {
    const nameSchema = z.object({
      full_name_ar: z.string().trim().max(100).refine(
        (value) => value.split(/\s+/).filter(Boolean).length >= 3 && /^[ء-ي\sـ-]+$/.test(value),
        t("enroll.err.nameArInvalid"),
      ),
      full_name_en: z.string().trim().max(100).refine(
        (value) => value.split(/\s+/).filter(Boolean).length >= 3 && /^[A-Za-z\s'-]+$/.test(value),
        t("enroll.err.nameEnInvalid"),
      ),
    }).safeParse(form);
    if (!nameSchema.success) toast.error(nameSchema.error.issues[0].message);
    return nameSchema.success;
  };

  const openTerms = () => {
    if (!ensureCourseInfo()) return;
    if (!allFieldsFilled) {
      toast.error(t("enroll.err.fillAll"));
      return;
    }
    if (!namesAreValid()) return;
    if (diplomaRequired && !diplomaFormAgreed) {
      setDiplomaFormOpen(true);
      return;
    }
    setTermsOpen(true);
  };

  const acceptDiplomaForm = () => {
    setDiplomaFormAgreed(true);
    setDiplomaFormOpen(false);
    setTermsOpen(true);
  };

  const submitForm = async () => {
    if (!ensureCourseInfo()) {
      setTermsOpen(false);
      return;
    }
    if (diplomaRequired && !diplomaFormAgreed) {
      setTermsOpen(false);
      setDiplomaFormOpen(true);
      toast.error(t("enroll.diplomaForm.required"));
      return;
    }
    if (!allFieldsFilled) {
      toast.error(t("enroll.err.fillAll"));
      return;
    }
    if (!namesAreValid()) return;
    if (!user) {
      toast.error(t("enroll.err.mustLogin"));
      navigate("/student/login");
      return;
    }
    setTermsOpen(false);
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setLoading(false);
      toast.error(t("enroll.err.sessionExpired"));
      navigate("/student/login");
      return;
    }
    const { data, error } = await supabase.from("enrollment_forms").insert({
      ...form,
      date_of_birth: form.date_of_birth || null,
      program_start_date: form.program_start_date || null,
      agreed: true,
      diploma_form_accepted_at: diplomaRequired ? new Date().toISOString() : null,
      user_id: user.id,
      course_id: course?.id ?? null,
      course_title: course?.title ?? null,
      payment_status: "pending",
    }).select("id").single();
    setLoading(false);
    if (error) {
      console.error("enrollment insert failed:", error);
      if (error.code === "42501" || /row-level security/i.test(error.message)) {
        toast.error(t("enroll.err.sessionExpiredRelogin"));
        navigate("/student/login");
      } else {
        toast.error(`${t("enroll.err.saveFailed")} ${error.message}`);
      }
      return;
    }
    setAgreed(true);
    setEnrollmentId(data?.id ?? null);
    toast.success(t("enroll.success.saved"));
    setDone(true);
  };

  const goPay = async () => {
    if (!enrollmentId || loading) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("paymob-checkout", {
        body: { enrollment_id: enrollmentId },
      });
      if (error || !data?.checkout_url) {
        toast.error(t("enroll.err.paymentInitFailed"));
        return;
      }
      window.location.href = data.checkout_url;
    } catch {
      toast.error(t("enroll.err.paymentInitFailed"));
    } finally {
      setLoading(false);
    }
  };


  const fields: { k: keyof typeof initial; label: string; type?: string }[] = [
    { k: "full_name_ar", label: t("enroll.field.full_name_ar") },
    { k: "full_name_en", label: t("enroll.field.full_name_en") },
    { k: "national_id", label: t("enroll.field.national_id") },
    { k: "nationality", label: t("enroll.field.nationality") },
    { k: "date_of_birth", label: t("enroll.field.date_of_birth"), type: "date" },
    { k: "education_level", label: t("enroll.field.education_level") },
    { k: "phone", label: t("enroll.field.phone"), type: "tel" },
    { k: "email", label: t("enroll.field.email"), type: "email" },
    { k: "program_start_date", label: t("enroll.field.program_start_date"), type: "date" },
  ];

  return (
    <PageTransition>
      <Seo
        title={`استمارة التسجيل${course ? ` في ${course.title}` : ""} | معهد بناء المستقبل المشرق`}
        description="سجّل بياناتك في استمارة الالتحاق بالدورة قبل إتمام الدفع الإلكتروني في معهد بناء المستقبل المشرق."
        path={`/courses/${id}/enroll`}
      />
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />
        <section className="container py-10 flex-1">
          <Link
            to={`/courses/${id}`}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary mb-6"
          >
            <ArrowRight className="w-3.5 h-3.5" /> {t("enroll.backToCourse")}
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
                  {t("enroll.formTitle")}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {t("enroll.instituteName")}
                </p>
              </div>
            </div>
            {course && (
              <p className="text-sm text-muted-foreground mb-6">
                {t("enroll.programLabel")} <span className="font-bold text-card-foreground">{course.title}</span>
                {course.price && <> — {t("enroll.feesLabel")} <span className="font-bold text-primary">{course.price}</span></>}
              </p>
            )}
            {course?.price && <TabbySnippet price={course.price} variant="promo" source="cart" className="mb-6" />}

            {authLoading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : !user ? (
              <div className="text-center py-10">
                <h2 className="font-black text-lg mb-2">{t("enroll.loginToContinueTitle")}</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  {t("enroll.loginToContinueMsg")}
                </p>
                <Link
                  to="/student/login"
                  className="gradient-primary text-white px-7 py-3 rounded-xl font-bold text-sm hover:opacity-90 inline-flex items-center gap-2"
                >
                  {t("enroll.login")}
                </Link>
              </div>
            ) : done ? (
              <div className="text-center py-10">
                <CheckCircle2 className="w-14 h-14 text-primary mx-auto mb-3" />
                <h2 className="font-black text-lg mb-2">{t("enroll.doneTitle")}</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  {t("enroll.doneMsg")}
                </p>
                <div className="flex flex-col md:flex-row items-start justify-center gap-3 w-full">
                  <div className="flex flex-col items-center gap-2 w-full md:w-auto md:min-w-[16rem]">
                    <TabbyPayButton
                      onClick={() => payWithTabby()}
                      loading={tabbyLoading}
                      disabled={!enrollmentId || loading}
                      className="w-full"
                    />
                    <TabbySnippet price={course?.price} variant="card" className="w-full text-right" />
                  </div>
                  <Button
                    disabled={loading || tabbyLoading || !enrollmentId}
                    onClick={goPay}
                    className="gradient-primary text-white px-7 py-3 rounded-xl font-bold text-sm hover:opacity-90 inline-flex items-center justify-center gap-2 w-full md:w-auto md:min-w-[16rem]"
                  >
                    {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowLeft className="w-3.5 h-3.5" />} {t("enroll.continuePayment")}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); openTerms(); }} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {fields.map((f) => (
                    <div key={f.k} className={f.k === "full_name_ar" || f.k === "full_name_en" ? "md:col-span-2" : ""}>
                      <label htmlFor={`enrollment-${f.k}`} className="block text-xs font-semibold text-card-foreground mb-1.5">
                        {f.label} <span className="text-destructive">*</span>
                      </label>
                      <input
                        id={`enrollment-${f.k}`}
                        required
                        type={f.type || "text"}
                        value={form[f.k]}
                        onChange={(e) => update(f.k, e.target.value)}
                         maxLength={f.k === "full_name_ar" || f.k === "full_name_en" ? 100 : undefined}
                         dir={f.k === "full_name_en" ? "ltr" : undefined}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-primary text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t("enroll.saveAndContinue")}
                </button>
              </form>
            )}
          </motion.div>
        </section>
        <Footer />
      </div>
      <DiplomaFormAgreementDialog
        open={diplomaFormOpen}
        onOpenChange={setDiplomaFormOpen}
        onAgree={acceptDiplomaForm}
      />
      <EnrollmentTermsAgreementDialog
        open={termsOpen}
        onOpenChange={setTermsOpen}
        onAgree={submitForm}
        loading={loading}
      />
    </PageTransition>
  );
};

export default EnrollmentFormPage;