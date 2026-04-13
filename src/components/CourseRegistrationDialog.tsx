import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface CourseRegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
}

const CourseRegistrationDialog = ({ open, onOpenChange, courseTitle }: CourseRegistrationDialogProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", nationalId: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.nationalId.trim()) {
      toast({ title: "خطأ", description: "يرجى تعبئة جميع الحقول", variant: "destructive" });
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم جوال صحيح (10 أرقام)", variant: "destructive" });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      toast({ title: "خطأ", description: "يرجى إدخال بريد إلكتروني صحيح", variant: "destructive" });
      return;
    }

    if (!/^[0-9]{10}$/.test(form.nationalId)) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم هوية صحيح (10 أرقام)", variant: "destructive" });
      return;
    }

    setLoading(true);

    const message = `مرحباً، أود التسجيل في دورة: ${courseTitle}%0Aالاسم: ${encodeURIComponent(form.name)}%0Aالجوال: ${form.phone}%0Aالبريد: ${encodeURIComponent(form.email)}%0Aرقم الهوية: ${form.nationalId}`;
    window.open(`https://wa.me/966559469814?text=${message}`, "_blank");

    toast({ title: "تم الإرسال", description: "تم إرسال طلب التسجيل بنجاح عبر الواتساب" });
    setForm({ name: "", phone: "", email: "", nationalId: "" });
    setLoading(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right text-xl">التسجيل في الدورة</DialogTitle>
          <p className="text-sm text-muted-foreground text-right mt-1">{courseTitle}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="name">الاسم الكامل</Label>
            <Input
              id="name"
              placeholder="أدخل اسمك الكامل"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">رقم الجوال</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="05XXXXXXXX"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              dir="ltr"
              className="text-right"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <Input
              id="email"
              type="email"
              placeholder="example@email.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              dir="ltr"
              className="text-right"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nationalId">رقم الهوية</Label>
            <Input
              id="nationalId"
              placeholder="أدخل رقم الهوية (10 أرقام)"
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
              dir="ltr"
              className="text-right"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "جاري الإرسال..." : "إرسال طلب التسجيل"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CourseRegistrationDialog;
