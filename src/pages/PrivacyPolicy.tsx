import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

const PrivacyPolicy = () => {
  return (
    <PageTransition>
      <Helmet>
        <title>سياسة الخصوصية | معهد بناء المستقبل المشرق</title>
        <meta
          name="description"
          content="سياسة الخصوصية لتطبيق وموقع معهد بناء المستقبل المشرق - كيف نجمع ونستخدم ونحمي بياناتك."
        />
        <link rel="canonical" href="/privacy-policy" />
      </Helmet>

      <Navbar />

      <main className="container py-16 max-w-4xl">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 font-heading">
          سياسة الخصوصية
        </h1>
        <p className="text-muted-foreground mb-10 text-sm">
          آخر تحديث: {new Date().toLocaleDateString("ar-SA")}
        </p>

        <article className="prose prose-lg max-w-none space-y-6 text-foreground/90 leading-loose">
          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">مقدمة</h2>
            <p>
              نحن في <strong>معهد بناء المستقبل المشرق</strong> نلتزم بحماية
              خصوصية مستخدمي تطبيقنا وموقعنا الإلكتروني. توضح هذه السياسة كيف
              نجمع المعلومات ونستخدمها ونحميها عند استخدامك لخدماتنا.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              المعلومات التي نجمعها
            </h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>الاسم الكامل ورقم الجوال عند التسجيل أو طلب الالتحاق بدورة.</li>
              <li>البريد الإلكتروني (عند استخدامه للتسجيل).</li>
              <li>الجنس ونوع المستخدم (طالب / متدرب).</li>
              <li>الدورة المسجل بها وملاحظات التسجيل.</li>
              <li>التقييمات والآراء التي تكتبها بشكل اختياري.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              كيف نستخدم معلوماتك
            </h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>تسجيلك في الدورات التدريبية والتواصل معك بشأنها.</li>
              <li>إدارة حسابك وتقديم الدعم الفني.</li>
              <li>تحسين خدماتنا وتجربة المستخدم.</li>
              <li>إرسال إشعارات تتعلق بحسابك أو دوراتك (لن نرسل إعلانات مزعجة).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">حماية البيانات</h2>
            <p>
              نستخدم تقنيات تشفير حديثة وقواعد بيانات آمنة (Row-Level Security)
              لحماية معلوماتك. لا نشارك بياناتك مع أي طرف ثالث لأغراض تسويقية.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">حقوقك</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>الوصول إلى بياناتك الشخصية في أي وقت من لوحة الطالب.</li>
              <li>طلب تعديل أو حذف بياناتك بالتواصل معنا.</li>
              <li>سحب موافقتك على استخدام بياناتك في أي وقت.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              الأذونات على الجوال
            </h2>
            <p>
              قد يطلب التطبيق أذونات مثل الإشعارات للتواصل معك. لن نطلب أي إذن
              غير ضروري لتقديم الخدمة.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">التواصل معنا</h2>
            <p>
              لأي استفسار حول الخصوصية، تواصل معنا على:
              <br />
              <strong>البريد:</strong> info@bbf-institute.com
              <br />
              <strong>الجوال:</strong>{" "}
              <span dir="ltr">+966 55 946 9814</span>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              تحديثات السياسة
            </h2>
            <p>
              قد نقوم بتحديث هذه السياسة من وقت لآخر. سننشر أي تحديثات على هذه
              الصفحة مع تاريخ آخر تعديل.
            </p>
          </section>
        </article>
      </main>

      <Footer />
    </PageTransition>
  );
};

export default PrivacyPolicy;
