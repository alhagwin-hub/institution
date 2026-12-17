import { Download, Eye, FileText } from "lucide-react";
import Seo from "@/components/Seo";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import kidsForm from "@/assets/forms/kids-registration-form.pdf.asset.json";
import diplomaForm from "@/assets/forms/diploma-registration-form.pdf.asset.json";
import qualifyingForm from "@/assets/forms/qualifying-courses-registration-form.pdf.asset.json";
import developmentForm from "@/assets/forms/development-courses-registration-form.pdf.asset.json";
import powerBiForm from "@/assets/forms/power-bi-registration-form.pdf.asset.json";

const forms = [
  { id: "diploma", ar: "استمارة الدبلوم", en: "Diploma registration form", file: diplomaForm },
  { id: "qualifying", ar: "استمارة الدورات التأهيلية", en: "Qualifying courses registration form", file: qualifyingForm },
  { id: "development", ar: "استمارة الدورات التطويرية (MOS)", en: "Development courses registration form (MOS)", file: developmentForm },
  { id: "power-bi", ar: "استمارة دورة Power BI الاحترافية (تطويري - عن بعد)", en: "Professional Power BI course form (remote)", file: powerBiForm },
  { id: "kids", ar: "استمارة الأطفال", en: "Children's registration form", file: kidsForm },
];

const RegistrationFormsPage = () => {
  const { lang, dir, t } = useLanguage();
  const en = lang === "en";
  return (
    <PageTransition>
      <Seo
        title="استمارات تسجيل الدورات | معهد بناء المستقبل المشرق"
        description="اطّلع على استمارات التسجيل وسياسات الحضور لكل برنامج في معهد بناء المستقبل المشرق قبل التسجيل."
        path="/registration-forms"
      />
      <div className="min-h-screen flex flex-col" dir={dir}>
        <TopBar />
        <Navbar />
        <main className="container flex-1 py-12">
          <header className="max-w-2xl mx-auto text-center mb-8">
            <h1 className="text-2xl md:text-3xl font-black text-foreground">{t("registrationForms")}</h1>
            <p className="text-muted-foreground mt-3">
              {en
                ? "Read the registration form and policies of your program before you enrol."
                : "اطّلع على استمارة البرنامج وسياساته قبل التسجيل فيه."}
            </p>
          </header>
          <ul className="max-w-3xl mx-auto grid gap-4">
            {forms.map((form) => {
              const title = en ? form.en : form.ar;
              return (
                <li key={form.id} className="card-modern p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-bold text-foreground">{title}</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">PDF</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button asChild size="sm">
                      <a href={form.file.url} target="_blank" rel="noopener noreferrer" className="gap-1.5" aria-label={`${en ? "View" : "عرض"} ${title}`}>
                        <Eye className="w-4 h-4" /> {en ? "View" : "عرض"}
                      </a>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <a href={form.file.url} download={`${form.ar}.pdf`} className="gap-1.5" aria-label={`${en ? "Download" : "تحميل"} ${title}`}>
                        <Download className="w-4 h-4" /> {en ? "Download" : "تحميل"}
                      </a>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
};

export default RegistrationFormsPage;
