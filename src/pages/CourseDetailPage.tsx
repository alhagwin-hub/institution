import { useParams, Link, useNavigate } from "react-router-dom";
import { Clock, ArrowRight, CheckCircle, BookOpen, Award, Users, ArrowLeft, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CourseRegistrationDialog from "@/components/CourseRegistrationDialog";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import { useState } from "react";
import { useCategories, useCourses } from "@/hooks/useCoursesData";
import { useStudentAuth } from "@/contexts/StudentAuthContext";
import { toast } from "sonner";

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
  const { user } = useStudentAuth();
  const [showRegister, setShowRegister] = useState(false);
  const { data: courses = [], isLoading } = useCourses();
  const { data: categories = [] } = useCategories();
  const course = courses.find((c) => c.id === id);
  const categoryName = categories.find((c) => c.id === course?.category_id)?.name || "";

  const handleWhatsApp = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!user) {
      e.preventDefault();
      toast.error("يجب تسجيل الدخول أولاً للاستفسار عبر واتساب");
      navigate(`/student/login?redirect=/courses/${id}`);
    }
  };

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
                </div>
                <button onClick={() => setShowRegister(true)}
                  className="w-full gradient-primary text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity shadow-sm mb-3">سجل الآن</button>
                <a href={`https://wa.me/966559469814?text=${encodeURIComponent(`مرحباً، أود الاستفسار عن دورة: ${course.title}`)}`}
                  target="_blank" rel="noopener noreferrer" onClick={handleWhatsApp}
                  className="block w-full text-center border-2 border-primary text-primary py-3 rounded-xl font-bold text-sm hover:bg-primary-light transition-colors">استفسار عبر واتساب</a>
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

            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
              className="bg-primary-light border border-primary/10 rounded-2xl p-8 text-center">
              <h3 className="text-lg font-bold text-card-foreground mb-2">مستعد للتسجيل؟</h3>
              <p className="text-muted-foreground mb-5 text-sm">سجل الآن وابدأ رحلتك التعليمية معنا</p>
              <button onClick={() => setShowRegister(true)}
                className="gradient-primary text-white px-7 py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity shadow-sm inline-flex items-center gap-1">
                سجل الآن <ArrowLeft className="w-3.5 h-3.5" />
              </button>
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
