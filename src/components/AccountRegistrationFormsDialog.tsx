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
  onRead: () => void;
};

const AccountRegistrationFormsDialog = ({ open, onOpenChange, forms, onRead }: Props) => {
  const { lang, dir } = useLanguage();
  const ar = lang === "ar";
  const [active, setActive] = useState(0);
  const [pages, setPages] = useState<Record<string, number[]>>({});
  const [totals, setTotals] = useState<Record<string, number>>({});
  const form = forms[active];
  const complete = (id: string) => totals[id] > 0 && pages[id]?.length === totals[id];
  const allRead = forms.length > 0 && forms.every((item) => complete(item.id));

  useEffect(() => {
    if (open) {
      setActive(0);
      setPages({});
      setTotals({});
    }
  }, [open, forms]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto" dir={dir}>
        <DialogHeader>
          <DialogTitle>{ar ? "استمارات التسجيل قبل إنشاء الحساب" : "Registration forms before creating your account"}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {ar ? "اطّلع على جميع صفحات الاستمارات المطلوبة، ثم تابع لقراءة الأحكام والشروط والموافقة عليها لإنشاء حسابك." : "View every page of the required forms, then read and accept the terms to create your account."}
        </p>
        <div className="flex flex-wrap gap-2">
          {forms.map((item, index) => (
            <Button key={item.id} type="button" variant={active === index ? "default" : "outline"} size="sm" onClick={() => setActive(index)}>
              {complete(item.id) && <CheckCircle2 className="h-4 w-4" />}
              {ar ? item.ar : item.en}
            </Button>
          ))}
        </div>
        {form && (
          <PdfPageViewer key={form.id} url={form.file.url} title={ar ? form.ar : form.en}
            onPageRendered={(page, total) => {
              setTotals((previous) => ({ ...previous, [form.id]: total }));
              setPages((previous) => ({ ...previous, [form.id]: [...new Set([...(previous[form.id] ?? []), page])] }));
            }}
          />
        )}
        {form && totals[form.id] > 0 && (
          <p role="status" className="text-xs text-muted-foreground">
            {ar ? "الصفحات المعروضة" : "Pages viewed"}: {pages[form.id]?.length ?? 0} / {totals[form.id]}
          </p>
        )}
        <Button type="button" disabled={!allRead} onClick={onRead}>
          {ar ? "المتابعة إلى الأحكام والشروط" : "Continue to the terms and conditions"}
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default AccountRegistrationFormsDialog;