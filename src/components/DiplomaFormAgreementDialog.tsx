import { useEffect, useState } from "react";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import PdfPageViewer from "@/components/common/PdfPageViewer";
import diplomaForm from "@/assets/forms/diploma-registration-form.pdf.asset.json";

type DiplomaFormAgreementDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgree: () => void;
  loading?: boolean;
};

const DiplomaFormAgreementDialog = ({
  open,
  onOpenChange,
  onAgree,
  loading = false,
}: DiplomaFormAgreementDialogProps) => {
  const { t, dir } = useLanguage();
  const [viewed, setViewed] = useState(false);
  const [formReady, setFormReady] = useState(false);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (open) {
      setViewed(false);
      setFormReady(false);
      setAgreed(false);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto" dir={dir}>
        <DialogHeader>
          <DialogTitle className="text-right">{t("enroll.diplomaForm.title")}</DialogTitle>
        </DialogHeader>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("enroll.diplomaForm.description")}
        </p>

        {!viewed ? (
          <Button type="button" className="w-full gap-2" onClick={() => setViewed(true)}>
            <FileText className="h-4 w-4" />
            {t("enroll.diplomaForm.view")}
          </Button>
        ) : (
          <div className="space-y-3">
            <PdfPageViewer
              url={diplomaForm.url}
              title={t("enroll.diplomaForm.title")}
              onReady={() => setFormReady(true)}
            />
            <Button asChild type="button" variant="outline" className="w-full gap-2">
              <a
                href={diplomaForm.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFormReady(true)}
              >
                <ExternalLink className="h-4 w-4" />
                {t("enroll.diplomaForm.openNew")}
              </a>
            </Button>
          </div>
        )}

        <div className="space-y-4 border-t border-border pt-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold leading-relaxed text-card-foreground">
            <input
              type="checkbox"
              checked={agreed}
              disabled={!formReady}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-primary"
            />
            <span>{t("enroll.diplomaForm.agreement")}</span>
          </label>
          <Button
            type="button"
            className="w-full"
            disabled={!formReady || !agreed || loading}
            onClick={onAgree}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("enroll.diplomaForm.continue")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DiplomaFormAgreementDialog;
