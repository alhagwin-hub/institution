import { ShieldCheck, Users, Lightbulb, BookOpen, HeadphonesIcon, Award } from "lucide-react";

const features = [
  { icon: ShieldCheck, title: "معتمد رسمياً", desc: "معتمد من المؤسسة العامة للتدريب التقني والمهني" },
  { icon: Users, title: "مدربون خبراء", desc: "نخبة من المدربين ذوي الخبرة العالية" },
  { icon: Lightbulb, title: "محتوى عملي", desc: "تطبيقات عملية تلامس الواقع الوظيفي" },
  { icon: BookOpen, title: "مناهج حديثة", desc: "مناهج محدثة تواكب تطورات سوق العمل" },
  { icon: HeadphonesIcon, title: "دعم مستمر", desc: "متابعة ودعم مستمر للمتدربين" },
  { icon: Award, title: "شهادات معتمدة", desc: "شهادات معترف بها تعزز سيرتك الذاتية" },
];

const WhyUsSection = () => (
  <section id="why-us" className="py-20 bg-muted">
    <div className="container">
      <p className="text-primary font-semibold text-center mb-2">لماذا نحن؟</p>
      <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-4">
        مميزات معهد بناء المستقبل المشرق
      </h2>
      <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">
        نسعى لتقديم تجربة تعليمية استثنائية تصنع منك نسخة أقوى وأكثر جاهزية للمستقبل
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f) => (
          <div key={f.title} className="bg-card rounded-xl p-8 text-center shadow-sm hover:shadow-md transition-shadow">
            <div className="w-16 h-16 rounded-full bg-primary-light mx-auto flex items-center justify-center mb-5">
              <f.icon className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-card-foreground mb-2">{f.title}</h3>
            <p className="text-muted-foreground text-sm">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default WhyUsSection;
