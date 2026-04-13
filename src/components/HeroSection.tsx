import { Award } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => (
  <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden">
    <img
      src={heroBg}
      alt="معهد بناء المستقبل المشرق"
      className="absolute inset-0 w-full h-full object-cover"
      width={1920}
      height={1080}
    />
    <div className="absolute inset-0 bg-hero-overlay/85" />

    <div className="relative z-10 text-center text-primary-foreground px-4 py-20 max-w-3xl mx-auto">
      <div className="inline-flex items-center gap-2 bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/20 rounded-full px-5 py-2 mb-8 text-sm">
        <Award className="w-4 h-4" />
        <span>معتمد من المؤسسة العامة للتدريب التقني والمهني</span>
      </div>

      <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
        معهد بناء المستقبل المشرق
      </h1>

      <p className="text-lg md:text-xl opacity-90 mb-10 leading-relaxed">
        نؤهلك بالمهارات اللازمة لمواكبة تطورات سوق العمل وصناعة مستقبل أفضل. دورات احترافية وشهادات معتمدة.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-4 mb-14">
        <a href="#courses" className="bg-primary-foreground text-primary font-semibold px-8 py-3 rounded-lg hover:opacity-90 transition-opacity">
          تصفح الدورات
        </a>
        <a href="#cta" className="border-2 border-primary-foreground text-primary-foreground font-semibold px-8 py-3 rounded-lg hover:bg-primary-foreground/10 transition-colors">
          تواصل معنا
        </a>
      </div>

      <div className="flex items-center justify-center gap-12 pt-8 border-t border-primary-foreground/20">
        <div className="text-center">
          <p className="text-3xl md:text-4xl font-bold">+1000</p>
          <p className="text-sm opacity-80 mt-1">متدرب</p>
        </div>
        <div className="text-center">
          <p className="text-3xl md:text-4xl font-bold">+30</p>
          <p className="text-sm opacity-80 mt-1">دورة تدريبية</p>
        </div>
      </div>
    </div>
  </section>
);

export default HeroSection;
