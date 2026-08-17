import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { useLanguage } from "@/contexts/LanguageContext";

const PrivacyPolicy = () => {
  const { t, lang } = useLanguage();

  return (
    <PageTransition>
      <Helmet>
        <title>{t("legal.privacy.pageTitle")}</title>
        <meta
          name="description"
          content={t("legal.privacy.metaDesc")}
        />
        <link rel="canonical" href="/privacy-policy" />
      </Helmet>

      <Navbar />

      <main className="container py-16 max-w-4xl">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 font-heading">
          {t("legal.privacy.title")}
        </h1>
        <p className="text-muted-foreground mb-10 text-sm">
          {t("legal.lastUpdated")} {new Date().toLocaleDateString(lang === "ar" ? "ar-SA" : "en-US")}
        </p>

        <article className="prose prose-lg max-w-none space-y-6 text-foreground/90 leading-loose">
          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.privacy.intro.title")}</h2>
            <p>
              {lang === "ar" ? (
                <>
                  نحن في <strong>{t("legal.privacy.instituteName")}</strong> نلتزم بحماية
                  خصوصية مستخدمي تطبيقنا وموقعنا الإلكتروني. توضح هذه السياسة كيف
                  نجمع المعلومات ونستخدمها ونحميها عند استخدامك لخدماتنا.
                </>
              ) : (
                <>
                  At <strong>{t("legal.privacy.instituteName")}</strong>, we are committed to protecting
                  the privacy of our app and website users. This policy explains how we
                  collect, use, and protect information when you use our services.
                </>
              )}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.privacy.collect.title")}
            </h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>{t("legal.privacy.collect.item1")}</li>
              <li>{t("legal.privacy.collect.item2")}</li>
              <li>{t("legal.privacy.collect.item3")}</li>
              <li>{t("legal.privacy.collect.item4")}</li>
              <li>{t("legal.privacy.collect.item5")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.privacy.use.title")}
            </h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>{t("legal.privacy.use.item1")}</li>
              <li>{t("legal.privacy.use.item2")}</li>
              <li>{t("legal.privacy.use.item3")}</li>
              <li>{t("legal.privacy.use.item4")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.privacy.protection.title")}</h2>
            <p>
              {t("legal.privacy.protection.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.privacy.rights.title")}</h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>{t("legal.privacy.rights.item1")}</li>
              <li>{t("legal.privacy.rights.item2")}</li>
              <li>{t("legal.privacy.rights.item3")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.privacy.permissions.title")}
            </h2>
            <p>
              {t("legal.privacy.permissions.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.contactUs.title")}</h2>
            <p>
              {t("legal.privacy.contact.body")}
              <br />
              <strong>{t("legal.contact.emailLabel")}</strong> info@bbf-institute.com
              <br />
              <strong>{t("legal.contact.phoneLabel")}</strong>{" "}
              <span dir="ltr">+966 55 946 9814</span>
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.privacy.updates.title")}
            </h2>
            <p>
              {t("legal.privacy.updates.body")}
            </p>
          </section>
        </article>
      </main>

      <Footer />
    </PageTransition>
  );
};

export default PrivacyPolicy;
