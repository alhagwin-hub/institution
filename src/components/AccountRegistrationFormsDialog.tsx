import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import PdfPageViewer from "@/components/common/PdfPageViewer";
import { useLanguage } from "@/contexts/LanguageContext";
import { registrationForms } from "@/lib/registrationForms";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  forms: typeof registrationForms;
  onRead: (viewedFormIds: string[]) => void;
};

const AccountRegistrationFormsDialog = ({ open, onOpenChange, forms, onRead }: Props) => {
  const { lang, dir } = useLanguage();
  const ar = lang === "ar";
  const [active, setActive] = useState(0);
  const [viewedFormIds, setViewedFormIds] = useState<string[]>([]);
  const form = forms[active];

  useEffect(() => {
    if (open) {
      setActive(0);
      setViewedFormIds([]);
    }
  }, [open, forms]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto" dir={dir}>
        <DialogHeader>
          <DialogTitle>{ar ? "استمارات التسجيل قبل إنشاء الحساب" : "Registration forms before creating your account"}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {ar ? "اعرض استمارتك، ثم تابع إلى الأحكام والشروط. لا يلزم قراءة جميع الصفحات أو فتح كل الاستمارات." : "View your form, then continue to the terms. You do not need to read every page or open all forms."}
        </p>
        <div className="flex flex-wrap gap-2">
          {forms.map((item, index) => (
            <Button key={item.id} type="button" variant={active === index ? "default" : "outline"} size="sm" onClick={() => setActive(index)}>
              {viewedFormIds.includes(item.id) && <CheckCircle2 className="h-4 w-4" />}
              {ar ? item.ar : item.en}
            </Button>
          ))}
        </div>
        {form && (
          <PdfPageViewer key={form.id} url={form.file.url} title={ar ? form.ar : form.en}
            onPageRendered={() => {
              setViewedFormIds((previous) => previous.includes(form.id) ? previous : [...previous, form.id]);
            }}
          />
        )}
        <Button type="button" disabled={viewedFormIds.length === 0} onClick={() => onRead(viewedFormIds)}>
          {ar ? "المتابعة إلى الأحكام والشروط" : "Continue to the terms and conditions"}
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default AccountRegistrationFormsDialog;