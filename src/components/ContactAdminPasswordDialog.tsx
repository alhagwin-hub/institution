import { KeyRound, MessageCircle, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useInstituteInfo } from "@/hooks/useInstituteInfo";

export const ContactAdminPasswordContent = () => {
  const info = useInstituteInfo();
  return (
    <div className="space-y-4 text-center">
      <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
        <KeyRound className="w-7 h-7 text-primary" />
      </div>
      <p className="text-sm text-card-foreground leading-relaxed">
        الرجاء التواصل مع الإدارة لإعادة تعيين كلمة السر.
      </p>
      <div className="flex flex-col gap-2">
        <a href={`https://wa.me/${info.institute_whatsapp}`} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 gradient-primary text-primary-foreground font-bold py-2.5 rounded-xl text-sm">
          <MessageCircle className="w-4 h-4" /> تواصل عبر واتساب
        </a>
        <a href={`tel:${info.institute_phone}`}
          className="inline-flex items-center justify-center gap-2 border border-border py-2.5 rounded-xl text-sm font-semibold" dir="ltr">
          <Phone className="w-4 h-4" /> {info.institute_phone}
        </a>
      </div>
    </div>
  );
};

const ContactAdminPasswordDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm" dir="rtl">
      <DialogHeader>
        <DialogTitle className="text-center">نسيت كلمة السر؟</DialogTitle>
        <DialogDescription className="sr-only">التواصل مع الإدارة</DialogDescription>
      </DialogHeader>
      <ContactAdminPasswordContent />
    </DialogContent>
  </Dialog>
);

export default ContactAdminPasswordDialog;
