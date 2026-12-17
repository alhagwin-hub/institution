import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Loader2, Lock } from "lucide-react";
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

const TermsBody = () => {
  const { t } = useLanguage();
  return (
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
  );
};

type ControlledProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgree: () => void;
  loading?: boolean;
  submitLabel?: string;
};

/**
 * Controlled terms dialog: shown when the user clicks "Save and continue to payment".
 * The user must scroll through the terms, then tick the checkbox at the bottom to
 * enable the "Save and continue to payment" button.
 */
export const EnrollmentTermsAgreementDialog = ({
  open,
  onOpenChange,
  onAgree,
  loading,
  submitLabel,
}: ControlledProps) => {
  const { t, dir } = useLanguage();
  const [agreed, setAgreed] = useState(false);
  const [reachedBottom, setReachedBottom] = useState(false);

  useEffect(() => {
    if (open) {
      setAgreed(false);
      setReachedBottom(false);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-hidden flex flex-col" dir={dir}>
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-right">{t("enroll.terms.title")}</DialogTitle>
        </DialogHeader>
        <div
          className="h-[58vh] overflow-y-auto pl-3 -ml-1"
          dir={dir}
          onScroll={(e) => {
            const el = e.currentTarget as HTMLElement;
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) {
              setReachedBottom(true);
            }
          }}
        >
          <TermsBody />
        </div>

        <div className="border-t border-border pt-4 mt-2 space-y-3 shrink-0">
          <label className="flex items-start gap-2 text-xs text-card-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              disabled={!reachedBottom}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 accent-primary w-4 h-4"
            />
            <span>
              {t("enroll.agreeText")} <span className="text-destructive">*</span>
            </span>
          </label>
          {!reachedBottom && (
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> {t("enroll.terms.scrollHint")}
            </p>
          )}
          <button
            type="button"
            disabled={!agreed || loading}
            onClick={onAgree}
            className="w-full gradient-primary text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitLabel ?? t("enroll.saveAndContinue")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/** Simple review-only trigger button (kept for any standalone usage). */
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
          <TermsBody />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default EnrollmentTermsDialog;
