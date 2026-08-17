import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { Clock, ArrowRight, CheckCircle, BookOpen, Award, Users, ArrowLeft, Loader2, CalendarDays, MapPin, XCircle, AlertCircle } from "lucide-react";

import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CourseRegistrationDialog from "@/components/CourseRegistrationDialog";
import TabbyPayButton from "@/components/TabbyPayButton";
import TabbySnippet from "@/components/TabbySnippet";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import { useEffect, useState } from "react";
import { useCategories, useCourses } from "@/hooks/useCoursesData";

const categoryTopics: Record<string, string[]> = {
  "إدارية": ["المفاهيم الأساسية والإطار النظري", "التخطيط الاستراتيجي وإدارة الأداء", "مهارات التواصل والقيادة الفعالة", "إعداد التقارير والعروض التقديمية", "تطبيقات عملية ودراسات حالة", "التقييم والاختبار النهائي"],
  "حاسب آلي": ["مقدمة في المفاهيم الأساسية والتقنيات", "الأدوات والبرمجيات المستخدمة", "التطبيق العملي والمشاريع", "تحليل البيانات ومعالجتها", "أمن المعلومات وأفضل الممارسات", "المشروع النهائي والتقييم"],
  "لغة انجليزية": ["القواعد النحوية والأساسيات", "مهارات الاستماع والمحادثة", "مهارات القراءة والفهم", "مهارات الكتابة والتعبير", "المفردات والتراكيب اللغوية", "اختبارات تقييمية ومراجعة شاملة"],
  "برامج أطفال": ["تعلم الحروف والأصوات الأساسية", "المفردات اليومية والمحادثات البسيطة", "الأنشطة التفاعلية والألعاب التعليمية", "القراءة المبسطة والقصص", "الأغاني والأناشيد التعليمية", "التقييم المستمر والأنشطة الختامية"],
  "شهادات احترافية": ["المفاهيم الأساسية ومتطلبات الشهادة", "المنهج الدراسي المعتمد دولياً", "التطبيقات العملية والتمارين", "نماذج اختبارات تجريبية", "استراتيجيات اجتياز الاختبار", "المراجعة النهائية والاختبار التحضيري"],
  "دبلومات": ["المقررات التأسيسية والمفاهيم الأساسية", "المقررات التخصصية المتقدمة", "التدريب العملي والميداني", "مشاريع التخرج والبحث", "مهارات سوق العمل والتوظيف", "الاختبارات النهائية والتخرج"],
};

const courseFeatures = [
  { icon: BookOpen, text: "مادة علمية معتمدة" },
  { icon: Award, text: "شهادة معتمدة عند الإتمام" },
  { icon: Users, text: "مدربون معتمدون وذوو خبرة" },
];

const CourseDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showRegister, setShowRegister] = useState(false);
  const { data: courses = [], isLoading } = useCourses();
  const { data: categories = [] } = useCategories();
  const course = courses.find((c) => c.id === id);
  const categoryName = categories.find((c) => c.id === course?.category_id)?.name || "";
  const hasManualPaymentUrl = !!course?.manual_payment_url?.trim();

  const payment = searchParams.get("payment");
  const paymentStatus = searchParams.get("status");
  const paymentId = searchParams.get("payment_id");
  const showPaymentBanner = payment === "tabby" && paymentStatus;
  const [verified, setVerified] = useState<null | {
    tabby_status: string;
    payment_status: string;
    rejection_reason: string | null;
  }>(null);
  const [verifying, setVerifying] = useState(false);

  // Verify the payment status on the backend (never trust the redirect alone)
  useEffect(() => {
    if (payment !== "tabby" || !paymentId) return;
    let active = true;
    setVerifying(true);
    supabase.functions
      .invoke("tabby-verify", { body: { payment_id: paymentId } })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) setVerified(data as typeof verified);
      })
      .finally(() => active && setVerifying(false));
    return () => {
      active = false;
    };
  }, [payment, paymentId]);

  const { data: sessions = [] } = useQuery({
    queryKey: ["public-course-sessions", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sessions")
        .select("id, title, session_date, start_time, end_time, location")
        .eq("course_id", id as string)
        .order("session_date")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex flex-col">
        <TopBar /><Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">الدورة غير موجودة</h1>
            <Link to="/courses" className="text-primary hover:underline">العودة للدورات</Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const topics = categoryTopics[categoryName] || categoryTopics["إدارية"];

  const paymentBanner = (() => {
    if (!showPaymentBanner) return null;
    if (verifying) {
      return {
        icon: Loader2,
        className: "bg-muted border-border text-foreground",
        title: "جارٍ التحقق من حالة الدفع",
        message: "يرجى الانتظار قليلاً بينما نتحقق من حالة عمليتك مع تابي.",
      };
    }
    const effective = verified?.tabby_status;
    if (effective === "AUTHORIZED" || effective === "CLOSED" || (!effective && paymentStatus === "success")) {
      return {
        icon: CheckCircle,
        className: "bg-emerald-50 border-emerald-200 text-emerald-800",
        title: effective ? "تم تأكيد الدفع" : "تم استلام طلب الدفع",
        message: effective
          ? "شكراً لك! تم تأكيد عملية الدفع عبر تابي وسيتم استكمال إجراءات تسجيلك."
          : "تم استلام طلب الدفع عبر تابي. سيتم مراجعته وتأكيد حالة التسجيل قريباً.",
      };
    }
    if (effective === "EXPIRED" || (!effective && paymentStatus === "cancel")) {
      return {
        icon: XCircle,
        className: "bg-amber-50 border-amber-200 text-amber-800",
        title: "تم إلغاء الدفع",
        message: "تم إلغاء عملية الدفع عبر تابي. يمكنك المحاولة مرة أخرى متى أردت.",
      };
    }
    const reason = verified?.rejection_reason;
    const rejectionMessage =
      reason === "not_available"
        ? "نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى."
        : reason === "order_amount_too_high"
        ? "قيمة الطلب تفوق الحد الأقصى المسموح به حاليًا مع تابي. يُرجى تخفيض قيمة السلة أو استخدام وسيلة دفع أخرى."
        : reason === "order_amount_too_low"
        ? "قيمة الطلب أقل من الحد الأدنى المطلوب لاستخدام خدمة تابي. يُرجى زيادة قيمة الطلب أو استخدام وسيلة دفع أخرى."
        : "لم تكتمل عملية الدفع عبر تابي. يمكنك المحاولة مرة أخرى أو اختيار وسيلة دفع أخرى.";
    return {
      icon: AlertCircle,
      className: "bg-red-50 border-red-200 text-red-800",
      title: "لم تكتمل العملية",
      message: rejectionMessage,
    };
  })();

  const clearPaymentBanner = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("payment");
    next.delete("status");
    next.delete("payment_id");
    setSearchParams(next, { replace: true });
  };

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col">
        <TopBar /><Navbar />

        <section className="gradient-hero py-16 relative overflow-hidden">
          <div className="absolute inset-0 gradient-primary opacity-15" />
          <div className="container relative z-10">
            <Link to="/courses" className="inline-flex items-center gap-1 text-white/60 hover:text-white mb-6 text-xs transition-colors">
              <ArrowRight className="w-3.5 h-3.5" /> العودة لجميع الدورات
            </Link>
            <div className="flex flex-col lg:flex-row gap-8 items-start">
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="flex-1">
                <span className="inline-block bg-white/15 backdrop-blur-sm text-white text-[11px] font-semibold rounded-full px-3 py-1 mb-4">{categoryName}</span>
                <h1 className="text-3xl md:text-4xl font-black text-white mb-4 leading-snug">{course.title}</h1>
                <p className="text-white/70 text-sm leading-relaxed mb-6 max-w-lg">{course.description}</p>
                <span className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 text-white/80 text-xs">
                  <Clock className="w-3.5 h-3.5" /> المدة: {course.duration}
                </span>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}
                className="card-modern p-6 w-full lg:w-80 shrink-0">
                <div className="text-center mb-5">
                  <p className="text-muted-foreground text-xs mb-1">رسوم الدورة</p>
                  <p className="text-3xl font-black text-gradient">{course.price}</p>
                  <TabbySnippet price={course.price} variant="promo" source="product" className="mt-3" />
                </div>
                <div className="space-y-3">
                  <button onClick={() => navigate(`/courses/${course.id}/enroll`)}
                    className="w-full gradient-primary text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity shadow-sm">
                    {hasManualPaymentUrl ? "الدفع اليدوي" : "ادفع الآن"}
                  </button>
                  <TabbyPayButton
                    onClick={() => navigate(`/courses/${course.id}/enroll?tabby=1`)}
                    className="w-full"
                  />
                </div>
                <div className="mt-5 space-y-3">
                  {courseFeatures.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <f.icon className="w-4 h-4 text-primary" />{f.text}
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {paymentBanner && (
          <div className="container pt-6">
            <div className={`rounded-2xl border p-4 flex items-start gap-3 ${paymentBanner.className}`}>
              <paymentBanner.icon className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-bold text-sm">{paymentBanner.title}</h3>
                <p className="text-xs opacity-90 mt-0.5">{paymentBanner.message}</p>
              </div>
              <button
                onClick={clearPaymentBanner}
                className="text-xs underline opacity-80 hover:opacity-100 shrink-0"
                aria-label="إغلاق"
              >
                إغلاق
              </button>
            </div>
          </div>
        )}

        <div className="container py-12 flex-1">
          <div className="max-w-3xl">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12">
              <h2 className="text-xl font-black text-card-foreground mb-6">محاور الدورة</h2>
              <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }} className="space-y-3">
                {topics.map((topic, i) => (
                  <motion.div key={i} variants={fadeUp} className="flex items-start gap-3 bg-muted/50 rounded-xl p-4">
                    <div className="w-8 h-8 rounded-lg gradient-primary text-white flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</div>
                    <span className="text-card-foreground font-medium text-sm">{topic}</span>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12">
              <h2 className="text-xl font-black text-card-foreground mb-6">ماذا ستحصل عليه؟</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {["شهادة معتمدة من المؤسسة العامة للتدريب التقني والمهني", "مادة علمية شاملة ومحدثة", "تدريب عملي وتطبيقي", "مدربون معتمدون ذوو خبرة", "بيئة تعليمية محفزة", "دعم ومتابعة بعد التدريب"].map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-muted-foreground text-xs">{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {sessions.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12">
                <h2 className="text-xl font-black text-card-foreground mb-6">جدول الجلسات</h2>
                <div className="space-y-3">
                  {sessions.map((s, i) => (
                    <div key={s.id} className="flex items-start gap-3 bg-muted/50 rounded-xl p-4">
                      <div className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-card-foreground">{s.title}</p>
                        <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="w-3.5 h-3.5" />
                            {new Date(s.session_date).toLocaleDateString("ar")}
                          </span>
                          {(s.start_time || s.end_time) && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {s.start_time?.slice(0, 5)}
                              {s.end_time ? ` - ${s.end_time.slice(0, 5)}` : ""}
                            </span>
                          )}
                          {s.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {s.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
                className="bg-primary-light border border-primary/10 rounded-2xl p-8 text-center">
                <h3 className="text-lg font-bold text-card-foreground mb-2">مستعد للتسجيل؟</h3>
                <p className="text-muted-foreground mb-5 text-sm">سجل الآن وابدأ رحلتك التعليمية معنا</p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button onClick={() => navigate(`/courses/${course.id}/enroll`)}
                    className="gradient-primary text-white px-7 py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity shadow-sm inline-flex items-center gap-1">
                    {hasManualPaymentUrl ? "الدفع اليدوي" : "ادفع الآن"} <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <TabbyPayButton
                    onClick={() => navigate(`/courses/${course.id}/enroll?tabby=1`)}
                  />
                </div>
            </motion.div>
          </div>
        </div>

        <CourseRegistrationDialog open={showRegister} onOpenChange={setShowRegister} courseId={course.id} courseTitle={course.title} />
        <Footer />
      </div>
    </PageTransition>
  );
};

export default CourseDetailPage;
