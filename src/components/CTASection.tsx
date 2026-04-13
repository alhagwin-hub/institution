const CTASection = () => (
  <section id="cta" className="py-20 bg-primary">
    <div className="container text-center">
      <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
        ابدأ رحلتك نحو مستقبل أفضل
      </h2>
      <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto">
        سجل الآن واحصل على استشارة مجانية لتحديد البرنامج التدريبي الأنسب لك
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <a
          href="https://wa.me/966559469814?text=مرحباً، أود الاستفسار عن البرامج التدريبية"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-primary-foreground text-primary font-semibold px-8 py-3 rounded-lg hover:opacity-90 transition-opacity"
        >
          سجل الآن
        </a>
        <a href="tel:+966559469814" className="border-2 border-primary-foreground text-primary-foreground font-semibold px-8 py-3 rounded-lg hover:bg-primary-foreground/10 transition-colors" dir="ltr">
          +966 55 946 9814
        </a>
      </div>
    </div>
  </section>
);

export default CTASection;
