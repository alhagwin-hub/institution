import { GraduationCap, Languages, Briefcase, MessageSquare, Award, Baby } from "lucide-react";

const services = [
  { icon: GraduationCap, title: "الدبلومات وبرامج التأهيل", desc: "برامج دبلوم معتمدة في مختلف التخصصات لتأهيلك لسوق العمل" },
  { icon: Languages, title: "برامج اللغات", desc: "دورات لغة انجليزية لجميع المستويات للكبار والأطفال" },
  { icon: Briefcase, title: "التطوير الإداري", desc: "برامج تطوير المهارات الإدارية والقيادية للموظفين" },
  { icon: MessageSquare, title: "الخدمات الاستشارية", desc: "استشارات تدريبية متخصصة للمؤسسات والأفراد" },
  { icon: Award, title: "الشهادات المهنية", desc: "برامج تحضيرية للشهادات المهنية المعتمدة" },
  { icon: Baby, title: "برامج الأطفال", desc: "برامج تعليمية مخصصة للأطفال لتنمية مهاراتهم" },
];

const ServicesSection = () => (
  <section id="services" className="py-20 bg-muted">
    <div className="container">
      <p className="text-primary font-semibold text-center mb-2">خدماتنا</p>
      <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-4">
        برامج التدريب والحلول
      </h2>
      <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">
        نقدم مجموعة متكاملة من البرامج التدريبية والحلول المهنية
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((s) => (
          <div key={s.title} className="bg-card rounded-xl p-8 shadow-sm hover:shadow-md transition-shadow group">
            <div className="w-14 h-14 rounded-xl bg-primary-light flex items-center justify-center mb-5 group-hover:bg-primary transition-colors">
              <s.icon className="w-7 h-7 text-primary group-hover:text-primary-foreground transition-colors" />
            </div>
            <h3 className="text-lg font-bold text-card-foreground mb-2">{s.title}</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default ServicesSection;
