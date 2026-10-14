import Seo from "@/components/Seo";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { HeartHandshake, GraduationCap, Handshake, Megaphone, Trophy, Newspaper } from "lucide-react";
import { motion } from "framer-motion";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition, { staggerContainer, fadeUp } from "@/components/PageTransition";
import ShaderHero from "@/components/ui/animated-shader-hero";

export const csrItems = [
  { id: "community-service", icon: HeartHandshake, title: "خدمة مجتمعية", desc: "مبادرات يقدّمها المعهد لخدمة المجتمع المحلي وأفراده." },
  { id: "free-courses", icon: GraduationCap, title: "دورات مجانية", desc: "دورات تدريبية مجانية لتمكين أفراد المجتمع وتطوير مهاراتهم." },
  { id: "community-partnership", icon: Handshake, title: "شراكة مجتمعية", desc: "شراكات مع الجهات والمؤسسات لخدمة المجتمع والتنمية." },
  { id: "awareness-events", icon: Megaphone, title: "فعاليات توعوية", desc: "فعاليات وحملات توعوية في مختلف المجالات." },
  { id: "competitions", icon: Trophy, title: "مسابقات تشجيعية", desc: "مسابقات تحفّز المتدربين وتكرّم المتميزين منهم." },
];

const NewsPage = () => {
  const { data: posts = [] } = useQuery({
    queryKey: ["news_posts"],
    queryFn: async () => (await supabase.from("news_posts").select("*").eq("is_published", true).order("event_date", { ascending: false, nullsFirst: false })).data ?? [],
  });
  return (
  <PageTransition>
    <Seo title="الأخبار والمسؤولية المجتمعية | معهد بناء المستقبل المشرق" description="أخبار المعهد ومبادرات المسؤولية المجتمعية: خدمة مجتمعية، دورات مجانية، شراكات، فعاليات توعوية ومسابقات." path="/news" />
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Navbar />
      <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
        <div className="text-center">
          <h1 className="text-3xl md:text-5xl font-black text-white mb-3">الأخبار</h1>
          <p className="text-white/70 text-sm">المسؤولية المجتمعية لمعهد بناء المستقبل المشرق</p>
        </div>
      </ShaderHero>
      <div className="container py-16 flex-1">
        <div className="flex items-center gap-2 mb-6">
          <Newspaper className="w-5 h-5 text-primary" />
          <h2 className="text-2xl font-black text-foreground">المسؤولية المجتمعية</h2>
        </div>
        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }} className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {csrItems.map((s) => (
            <motion.div key={s.id} id={s.id} variants={fadeUp} className="card-modern p-7 scroll-mt-28">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                  <s.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-card-foreground">{s.title}</h3>
                  <p className="text-muted-foreground text-xs mt-1">{s.desc}</p>
                </div>
              </div>
              <div className="mt-4 space-y-4">
                {posts.filter((p) => p.category === s.id).length === 0 && <p className="text-muted-foreground text-xs">لا توجد أخبار منشورة بعد.</p>}
                {posts.filter((p) => p.category === s.id).map((p) => (
                  <article key={p.id} className="border-t pt-4">
                    {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-44 object-cover rounded-lg mb-3" loading="lazy" />}
                    {p.event_date && <div className="text-xs text-primary">{p.event_date}</div>}
                    <h4 className="font-bold text-card-foreground">{p.title}</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-line mt-1">{p.body}</p>
                  </article>
                ))}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
      <Footer />
    </div>
  </PageTransition>
  );
};

export default NewsPage;
