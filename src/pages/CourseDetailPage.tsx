import { useParams, Link } from "react-router-dom";
import { Clock, ArrowRight, CheckCircle, BookOpen, Award, Users } from "lucide-react";
import { motion } from "framer-motion";
import { courses } from "@/data/courses";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CourseRegistrationDialog from "@/components/CourseRegistrationDialog";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import { useState } from "react";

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
  const [showRegister, setShowRegister] = useState(false);
  const course = courses.find((c) => c.id === Number(id));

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

  const topics = categoryTopics[course.category] || categoryTopics["إدارية"];

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col">
        <TopBar /><Navbar />

        <section className="bg-gradient-to-br from-primary to-primary-dark py-16">
          <div className="container">
            <Link to="/courses" className="inline-flex items-center gap-1 text-primary-foreground/80 hover:text-primary-foreground mb-6 text-sm transition-colors">
              <ArrowRight className="w-4 h-4" /> العودة لجميع الدورات
            </Link>
            <div className="flex flex-col lg:flex-row gap-8 items-start">
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="flex-1">
                <span className="inline-block bg-white/20 text-primary-foreground text-xs font-semibold rounded-full px-4 py-1.5 mb-4">{course.category}</span>
                <h1 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4 leading-snug">{course.title}</h1>
                <p className="text-primary-foreground/90 text-lg leading-relaxed mb-6">{course.description}</p>
                <div className="flex flex-wrap gap-4 text-primary-foreground/80 text-sm">
                  <span className="flex items-center gap-1.5 bg-white/10 rounded-full px-4 py-2"><Clock className="w-4 h-4" /> المدة: {course.duration}</span>
                </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}
                className="bg-card rounded-2xl shadow-xl p-6 w-full lg:w-80 shrink-0">
                <div className="text-center mb-6">
                  <p className="text-muted-foreground text-sm mb-1">رسوم الدورة</p>
                  <p className="text-3xl font-bold text-primary">{course.price}</p>
                </div>
                <button onClick={() => setShowRegister(true)}
                  className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-bold text-base hover:bg-primary-dark transition-colors mb-3">سجل الآن</button>
                <a href={`https://wa.me/966559469814?text=${encodeURIComponent(`مرحباً، أود الاستفسار عن دورة: ${course.title}`)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="block w-full text-center border-2 border-primary text-primary py-3 rounded-xl font-bold text-base hover:bg-primary-light transition-colors">استفسار عبر واتساب</a>
                <div className="mt-6 space-y-3">
                  {courseFeatures.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground"><f.icon className="w-4 h-4 text-primary" />{f.text}</div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <div className="container py-12 flex-1">
          <div className="max-w-3xl">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12">
              <h2 className="text-2xl font-bold text-card-foreground mb-6">محاور الدورة</h2>
              <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }} className="space-y-3">
                {topics.map((topic, i) => (
                  <motion.div key={i} variants={fadeUp} className="flex items-start gap-3 bg-muted/50 rounded-xl p-4">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shrink-0 mt-0.5">{i + 1}</div>
                    <span className="text-card-foreground font-medium">{topic}</span>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12">
              <h2 className="text-2xl font-bold text-card-foreground mb-6">ماذا ستحصل عليه؟</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {["شهادة معتمدة من المؤسسة العامة للتدريب التقني والمهني", "مادة علمية شاملة ومحدثة", "تدريب عملي وتطبيقي", "مدربون معتمدون ذوو خبرة", "بيئة تعليمية محفزة", "دعم ومتابعة بعد التدريب"].map((item, i) => (
                  <div key={i} className="flex items-start gap-2"><CheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" /><span className="text-muted-foreground text-sm">{item}</span></div>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
              className="bg-primary/5 border border-primary/20 rounded-2xl p-8 text-center">
              <h3 className="text-xl font-bold text-card-foreground mb-2">مستعد للتسجيل؟</h3>
              <p className="text-muted-foreground mb-6">سجل الآن وابدأ رحلتك التعليمية معنا</p>
              <button onClick={() => setShowRegister(true)}
                className="bg-primary text-primary-foreground px-8 py-3 rounded-xl font-bold hover:bg-primary-dark transition-colors">سجل الآن</button>
            </motion.div>
          </div>
        </div>

        <CourseRegistrationDialog open={showRegister} onOpenChange={setShowRegister} courseTitle={course.title} />
        <Footer />
      </div>
    </PageTransition>
  );
};

export default CourseDetailPage;
