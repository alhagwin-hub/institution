import { KeyRound, MessageCircle, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const SUPPORT_PHONE = "0578979670";
const SUPPORT_WHATSAPP = "966578979670";

export const ContactAdminPasswordContent = () => (
  <div className="space-y-4 text-center">
    <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
      <KeyRound className="w-7 h-7 text-primary" />
    </div>
    <p className="text-sm text-card-foreground leading-relaxed">
      الرجاء التواصل مع الدعم الفني لإعادة تعيين كلمة المرور.
    </p>
    <div className="flex flex-col gap-2">
      <a href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent("السلام عليكم، نسيت كلمة المرور لحسابي في موقع المعهد")}`} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-2 gradient-primary text-primary-foreground font-bold py-2.5 rounded-xl text-sm">
        <MessageCircle className="w-4 h-4" /> تواصل مع الدعم الفني عبر واتساب
      </a>
      <a href={`tel:${SUPPORT_PHONE}`}
        className="inline-flex items-center justify-center gap-2 border border-border py-2.5 rounded-xl text-sm font-semibold" dir="ltr">
        <Phone className="w-4 h-4" /> {SUPPORT_PHONE}
      </a>
    </div>
  </div>
);

const ContactAdminPasswordDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm" dir="rtl">
      <DialogHeader>
        <DialogTitle className="text-center">نسيت كلمة المرور؟</DialogTitle>
        <DialogDescription className="sr-only">التواصل مع الدعم الفني</DialogDescription>
      </DialogHeader>
      <ContactAdminPasswordContent />
    </DialogContent>
  </Dialog>
);

export default ContactAdminPasswordDialog;
