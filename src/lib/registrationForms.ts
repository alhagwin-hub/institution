import kidsForm from "@/assets/forms/kids-registration-form.pdf.asset.json";
import diplomaForm from "@/assets/forms/diploma-registration-form.pdf.asset.json";
import qualifyingForm from "@/assets/forms/qualifying-courses-registration-form.pdf.asset.json";
import developmentForm from "@/assets/forms/development-courses-registration-form.pdf.asset.json";
import powerBiForm from "@/assets/forms/power-bi-registration-form.pdf.asset.json";

export const registrationForms = [
  { id: "diploma", ar: "استمارة الدبلوم", en: "Diploma registration form", file: diplomaForm },
  { id: "qualifying", ar: "استمارة الدورات التأهيلية", en: "Qualifying courses registration form", file: qualifyingForm },
  { id: "development", ar: "استمارة الدورات التطويرية (MOS)", en: "Development courses registration form (MOS)", file: developmentForm },
  { id: "power-bi", ar: "استمارة دورة Power BI الاحترافية (تطويري - عن بعد)", en: "Professional Power BI course form (remote)", file: powerBiForm },
  { id: "kids", ar: "استمارة الأطفال", en: "Children's registration form", file: kidsForm },
];

