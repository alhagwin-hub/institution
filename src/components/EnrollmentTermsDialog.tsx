import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const Section = ({ title, items }: { title: string; items: string[] }) => (
  <div className="space-y-1.5">
    <h3 className="font-black text-sm text-card-foreground">{title}</h3>
    <ul className="list-disc pr-5 space-y-1 text-xs text-muted-foreground leading-relaxed">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  </div>
);

const EnrollmentTermsDialog = () => {
  const { t, dir } = useLanguage();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-primary/30 bg-primary/5 text-xs font-bold text-primary hover:bg-primary/10 transition-colors"
        >
          <FileText className="w-3.5 h-3.5" /> {t("enroll.terms.title")}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh]" dir={dir}>
        <DialogHeader>
          <DialogTitle className="text-right">{t("enroll.terms.title")}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="h-[65vh] pl-3">
          <div className="space-y-5 text-right pb-4">
            <p className="text-xs text-muted-foreground leading-relaxed bg-muted/50 rounded-lg p-3">
              {t("enroll.terms.note")}
            </p>

            <Section
              title={t("enroll.terms.section.attendance.title")}
              items={[
                t("enroll.terms.section.attendance.1"),
                t("enroll.terms.section.attendance.2"),
                t("enroll.terms.section.attendance.3"),
                t("enroll.terms.section.attendance.4"),
                t("enroll.terms.section.attendance.5"),
                t("enroll.terms.section.attendance.6"),
                t("enroll.terms.section.attendance.7"),
                t("enroll.terms.section.attendance.8"),
                t("enroll.terms.section.attendance.9"),
                t("enroll.terms.section.attendance.10"),
                t("enroll.terms.section.attendance.11"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.dropout.title")}
              items={[
                t("enroll.terms.section.dropout.1"),
                t("enroll.terms.section.dropout.2"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.withdrawal.title")}
              items={[
                t("enroll.terms.section.withdrawal.1"),
                t("enroll.terms.section.withdrawal.2"),
                t("enroll.terms.section.withdrawal.3"),
                t("enroll.terms.section.withdrawal.4"),
                t("enroll.terms.section.withdrawal.5"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.exams.title")}
              items={[
                t("enroll.terms.section.exams.1"),
                t("enroll.terms.section.exams.2"),
                t("enroll.terms.section.exams.3"),
                t("enroll.terms.section.exams.4"),
                t("enroll.terms.section.exams.5"),
                t("enroll.terms.section.exams.6"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.certificates.title")}
              items={[
                t("enroll.terms.section.certificates.1"),
                t("enroll.terms.section.certificates.2"),
                t("enroll.terms.section.certificates.3"),
                t("enroll.terms.section.certificates.4"),
                t("enroll.terms.section.certificates.5"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.payments.title")}
              items={[
                t("enroll.terms.section.payments.1"),
                t("enroll.terms.section.payments.2"),
                t("enroll.terms.section.payments.3"),
                t("enroll.terms.section.payments.4"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.acknowledgements.title")}
              items={[
                t("enroll.terms.section.acknowledgements.1"),
                t("enroll.terms.section.acknowledgements.2"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.general.title")}
              items={[
                t("enroll.terms.section.general.1"),
                t("enroll.terms.section.general.2"),
                t("enroll.terms.section.general.3"),
                t("enroll.terms.section.general.4"),
              ]}
            />

            <Section
              title={t("enroll.terms.section.developmental.title")}
              items={[
                t("enroll.terms.section.developmental.1"),
                t("enroll.terms.section.developmental.2"),
                t("enroll.terms.section.developmental.3"),
                t("enroll.terms.section.developmental.4"),
              ]}
            />
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default EnrollmentTermsDialog;
