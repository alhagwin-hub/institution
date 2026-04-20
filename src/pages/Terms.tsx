import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

const Terms = () => {
  return (
    <PageTransition>
      <Helmet>
        <title>الشروط والأحكام | معهد بناء المستقبل المشرق</title>
        <meta
          name="description"
          content="الشروط والأحكام لاستخدام تطبيق وموقع معهد بناء المستقبل المشرق."
        />
        <link rel="canonical" href="/terms" />
      </Helmet>

      <Navbar />

      <main className="container py-16 max-w-4xl">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 font-heading">
          الشروط والأحكام
        </h1>
        <p className="text-muted-foreground mb-10 text-sm">
          آخر تحديث: {new Date().toLocaleDateString("ar-SA")}
        </p>

        <article className="prose prose-lg max-w-none space-y-6 text-foreground/90 leading-loose">
          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">القبول بالشروط</h2>
            <p>
              باستخدامك لتطبيق وموقع <strong>معهد بناء المستقبل المشرق</strong>،
              فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق
              عليها، يرجى عدم استخدام الخدمة.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              استخدام الخدمة
            </h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>الخدمة مخصصة للأشخاص الذين تجاوزوا 13 عاماً.</li>
              <li>أنت مسؤول عن سرية بيانات حسابك.</li>
              <li>يجب تقديم معلومات صحيحة وحديثة عند التسجيل.</li>
              <li>يحظر استخدام الخدمة لأي غرض غير قانوني.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              التسجيل في الدورات
            </h2>
            <p>
              تسجيلك في الدورة من خلال التطبيق يعتبر طلب اهتمام، وسيتم التواصل
              معك لاحقاً لتأكيد التسجيل وترتيب الدفع وفق سياسة المعهد.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              المحتوى والملكية الفكرية
            </h2>
            <p>
              جميع المحتويات الموجودة في التطبيق (نصوص، صور، شعارات، تصاميم)
              مملوكة لمعهد بناء المستقبل المشرق ومحمية بقوانين حقوق النشر.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">إلغاء الحساب</h2>
            <p>
              يحق لنا تعليق أو إنهاء حسابك في حال مخالفتك للشروط، مع إشعارك
              بذلك. كما يمكنك حذف حسابك في أي وقت بالتواصل معنا.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              تحديد المسؤولية
            </h2>
            <p>
              تقدم الخدمة "كما هي" دون أي ضمانات. لن نكون مسؤولين عن أي أضرار
              غير مباشرة ناتجة عن استخدام التطبيق.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              تعديل الشروط
            </h2>
            <p>
              نحتفظ بحق تعديل هذه الشروط في أي وقت. سيتم إشعار المستخدمين
              بالتعديلات الجوهرية.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              القانون المعمول به
            </h2>
            <p>
              تخضع هذه الشروط لأنظمة وقوانين المملكة العربية السعودية.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">التواصل</h2>
            <p>
              لأي استفسار:
              <br />
              <strong>البريد:</strong> info@bbf-institute.com
              <br />
              <strong>الجوال:</strong>{" "}
              <span dir="ltr">+966 55 946 9814</span>
            </p>
          </section>
        </article>
      </main>

      <Footer />
    </PageTransition>
  );
};

export default Terms;
