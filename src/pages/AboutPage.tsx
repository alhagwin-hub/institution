import { ShieldCheck, Users, Lightbulb, BookOpen, HeadphonesIcon, Award } from "lucide-react";
import { Link } from "react-router-dom";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const features = [
  { icon: ShieldCheck, title: "معتمد رسمياً", desc: "معتمد من المؤسسة العامة للتدريب التقني والمهني" },
  { icon: Users, title: "مدربون خبراء", desc: "نخبة من المدربين ذوي الخبرة العالية" },
  { icon: Lightbulb, title: "محتوى عملي", desc: "تطبيقات عملية تلامس الواقع الوظيفي" },
  { icon: BookOpen, title: "مناهج حديثة", desc: "مناهج محدثة تواكب تطورات سوق العمل" },
  { icon: HeadphonesIcon, title: "دعم مستمر", desc: "متابعة ودعم مستمر للمتدربين" },
  { icon: Award, title: "شهادات معتمدة", desc: "شهادات معترف بها تعزز سيرتك الذاتية" },
];

const AboutPage = () => (
  <div className="min-h-screen flex flex-col">
    <TopBar />
    <Navbar />

    <section className="bg-primary py-16">
      <div className="container text-center text-primary-foreground">
        <h1 className="text-3xl md:text-5xl font-bold mb-4">من نحن</h1>
        <p className="text-lg opacity-90">تعرف على معهد بناء المستقبل المشرق</p>
      </div>
    </section>

    <div className="container py-16 flex-1">
      {/* About text */}
      <div className="max-w-3xl mx-auto text-center mb-16">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">معهد بناء المستقبل المشرق</h2>
        <p className="text-muted-foreground leading-relaxed mb-4">
          معهد تدريبي معتمد من المؤسسة العامة للتدريب التقني والمهني، نسعى إلى تأهيل الكوادر الوطنية بالمهارات اللازمة لمواكبة تطورات سوق العمل وصناعة مستقبل أفضل.
        </p>
        <p className="text-muted-foreground leading-relaxed">
          نقدم مجموعة متكاملة من البرامج التدريبية المعتمدة تشمل الدبلومات، دورات اللغة الإنجليزية، برامج الأطفال، الحاسب الآلي، الشهادات الاحترافية، والبرامج الإدارية، بإشراف نخبة من المدربين المعتمدين.
        </p>
      </div>

      {/* Stats */}
      <div className="flex items-center justify-center gap-16 mb-16">
        <div className="text-center">
          <p className="text-4xl font-bold text-primary">+1000</p>
          <p className="text-muted-foreground mt-1">متدرب</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-bold text-primary">+30</p>
          <p className="text-muted-foreground mt-1">دورة تدريبية</p>
        </div>
      </div>

      {/* Features */}
      <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">لماذا نحن؟</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f) => (
          <div key={f.title} className="bg-card rounded-xl p-8 text-center shadow-sm border">
            <div className="w-16 h-16 rounded-full bg-primary-light mx-auto flex items-center justify-center mb-5">
              <f.icon className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-card-foreground mb-2">{f.title}</h3>
            <p className="text-muted-foreground text-sm">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>

    {/* CTA */}
    <section className="bg-primary py-16">
      <div className="container text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-4">ابدأ رحلتك نحو مستقبل أفضل</h2>
        <p className="text-primary-foreground/80 mb-6">سجل الآن واحصل على استشارة مجانية لتحديد البرنامج التدريبي الأنسب لك</p>
        <Link to="/courses" className="inline-block bg-primary-foreground text-primary px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity">
          تصفح الدورات
        </Link>
      </div>
    </section>

    <Footer />
  </div>
);

export default AboutPage;
