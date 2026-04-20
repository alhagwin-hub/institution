import { ShieldCheck, Users, Lightbulb, BookOpen, HeadphonesIcon, Award } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";
import { VerticalImageStack, type StackImage } from "@/components/ui/vertical-image-stack";

const features = [
  { icon: ShieldCheck, title: "معتمد رسمياً", desc: "معتمد من المؤسسة العامة للتدريب التقني والمهني" },
  { icon: Users, title: "مدربون خبراء", desc: "نخبة من المدربين ذوي الخبرة العالية" },
  { icon: Lightbulb, title: "محتوى عملي", desc: "تطبيقات عملية تلامس الواقع الوظيفي" },
  { icon: BookOpen, title: "مناهج حديثة", desc: "مناهج محدثة تواكب تطورات سوق العمل" },
  { icon: HeadphonesIcon, title: "دعم مستمر", desc: "متابعة ودعم مستمر للمتدربين" },
  { icon: Award, title: "شهادات معتمدة", desc: "شهادات معترف بها تعزز سيرتك الذاتية" },
];

const AboutPage = () => {
  const { data: stackImages } = useQuery({
    queryKey: ["about_stack_images"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("about_stack_images")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data || []).map((it) => ({
        id: it.id,
        src: it.image_url,
        alt: it.alt || "",
      })) as StackImage[];
    },
  });

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <Navbar />

        <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
          <div className="text-center">
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="text-3xl md:text-5xl font-black text-white mb-3">من نحن</motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              className="text-white/70 text-sm">تعرف على معهد بناء المستقبل المشرق</motion.p>
          </div>
        </ShaderHero>

        <div className="container py-16 flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center mb-16">
            {/* Left: text + stats */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="order-2 lg:order-1 text-center lg:text-right"
            >
              <h2 className="text-2xl md:text-3xl font-black text-foreground mb-5">معهد بناء المستقبل المشرق</h2>
              <p className="text-muted-foreground leading-relaxed mb-4 text-sm">
                معهد تدريبي معتمد من المؤسسة العامة للتدريب التقني والمهني، نسعى إلى تأهيل الكوادر الوطنية بالمهارات اللازمة لمواكبة تطورات سوق العمل وصناعة مستقبل أفضل.
              </p>
              <p className="text-muted-foreground leading-relaxed text-sm mb-8">
                نقدم مجموعة متكاملة من البرامج التدريبية المعتمدة تشمل الدبلومات، دورات اللغة الإنجليزية، برامج الأطفال، الحاسب الآلي، الشهادات الاحترافية، والبرامج الإدارية.
              </p>
              <div className="flex items-center justify-center lg:justify-start gap-12">
                {[
                  { value: "+1000", label: "متدرب" },
                  { value: "+30", label: "دورة تدريبية" },
                ].map((s, i) => (
                  <div key={i} className="text-center">
                    <p className="text-4xl font-black text-gradient">{s.value}</p>
                    <p className="text-muted-foreground mt-1 text-sm">{s.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: vertical image stack */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="order-1 lg:order-2"
            >
              <VerticalImageStack images={stackImages && stackImages.length > 0 ? stackImages : undefined} />
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-10">
            <span className="text-primary text-sm font-semibold">مميزاتنا</span>
            <h2 className="text-2xl md:text-3xl font-black text-foreground mt-2">لماذا نحن؟</h2>
          </motion.div>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <motion.div key={f.title} variants={fadeUp} className="card-modern p-7 text-center">
                <div className="w-14 h-14 rounded-2xl gradient-primary mx-auto flex items-center justify-center mb-5 shadow-sm">
                  <f.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-base font-bold text-card-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-xs">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="gradient-hero py-16 relative overflow-hidden">
          <div className="absolute inset-0 gradient-primary opacity-15" />
          <div className="container text-center relative z-10">
            <h2 className="text-2xl md:text-3xl font-black text-white mb-3">ابدأ رحلتك نحو مستقبل أفضل</h2>
            <p className="text-white/60 mb-6 text-sm">سجل الآن واحصل على استشارة مجانية</p>
            <Link to="/courses" className="inline-block bg-white text-foreground px-7 py-3 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg">تصفح الدورات</Link>
          </div>
        </motion.section>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default AboutPage;
