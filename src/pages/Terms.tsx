import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { useLanguage } from "@/contexts/LanguageContext";

const Terms = () => {
  const { t, lang } = useLanguage();

  return (
    <PageTransition>
      <Helmet>
        <title>{t("legal.terms.pageTitle")}</title>
        <meta
          name="description"
          content={t("legal.terms.metaDesc")}
        />
        <link rel="canonical" href="/terms" />
      </Helmet>

      <Navbar />

      <main className="container py-16 max-w-4xl">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 font-heading">
          {t("legal.terms.title")}
        </h1>
        <p className="text-muted-foreground mb-10 text-sm">
          {t("legal.lastUpdated")} {new Date().toLocaleDateString(lang === "ar" ? "ar-SA" : "en-US")}
        </p>

        <article className="prose prose-lg max-w-none space-y-6 text-foreground/90 leading-loose">
          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.terms.accept.title")}</h2>
            <p>
              {lang === "ar" ? (
                <>
                  باستخدامك لتطبيق وموقع <strong>{t("legal.privacy.instituteName")}</strong>،
                  فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق
                  عليها، يرجى عدم استخدام الخدمة.
                </>
              ) : (
                <>
                  By using the <strong>{t("legal.privacy.instituteName")}</strong> app and website,
                  you agree to abide by these terms and conditions. If you do not
                  agree to them, please do not use the service.
                </>
              )}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.terms.usage.title")}
            </h2>
            <ul className="list-disc pr-6 space-y-2">
              <li>{t("legal.terms.usage.item1")}</li>
              <li>{t("legal.terms.usage.item2")}</li>
              <li>{t("legal.terms.usage.item3")}</li>
              <li>{t("legal.terms.usage.item4")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.terms.registration.title")}
            </h2>
            <p>
              {t("legal.terms.registration.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.terms.ip.title")}
            </h2>
            <p>
              {t("legal.terms.ip.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.terms.cancellation.title")}</h2>
            <p>
              {t("legal.terms.cancellation.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.terms.liability.title")}
            </h2>
            <p>
              {t("legal.terms.liability.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.terms.modification.title")}
            </h2>
            <p>
              {t("legal.terms.modification.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">
              {t("legal.terms.law.title")}
            </h2>
            <p>
              {t("legal.terms.law.body")}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3 font-heading">{t("legal.terms.contact.title")}</h2>
            <p>
              {t("legal.terms.contact.body")}
              <br />
              <strong>{t("legal.contact.emailLabel")}</strong> info@bbf-institute.com
              <br />
              <strong>{t("legal.contact.phoneLabel")}</strong>{" "}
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
