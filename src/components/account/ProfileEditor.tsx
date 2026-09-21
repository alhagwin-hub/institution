import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type ProfileForm = {
  full_name_ar: string;
  full_name_en: string;
  national_id: string;
  nationality: string;
  date_of_birth: string;
  education_level: string;
  phone: string;
  gender: string;
  user_type: string;
};

const EMPTY_FORM: ProfileForm = {
  full_name_ar: "",
  full_name_en: "",
  national_id: "",
  nationality: "",
  date_of_birth: "",
  education_level: "",
  phone: "",
  gender: "",
  user_type: "student",
};

const isArabicTripleName = (value: string) => {
  const words = value.trim().split(/\s+/);
  return words.length >= 3 && /^[ء-ي][ء-ي\sـ-]*$/.test(value.trim());
};

const isEnglishTripleName = (value: string) => {
  const words = value.trim().split(/\s+/);
  return words.length >= 3 && /^[A-Za-z][A-Za-z\s'-]*$/.test(value.trim());
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">{label}</label>
    {children}
  </div>
);

type ProfileEditorProps = {
  userId: string;
  buttonClassName?: string;
};

const ProfileEditor = ({ userId, buttonClassName }: ProfileEditorProps) => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["editable-profile", userId],
    enabled: open && Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name,full_name_ar,full_name_en,national_id,nationality,date_of_birth,education_level,phone,gender,user_type")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name_ar: profile.full_name_ar || profile.full_name || "",
      full_name_en: profile.full_name_en || "",
      national_id: profile.national_id || "",
      nationality: profile.nationality || "",
      date_of_birth: profile.date_of_birth || "",
      education_level: profile.education_level || "",
      phone: profile.phone || "",
      gender: profile.gender || "",
      user_type: profile.user_type === "visitor" ? "visitor" : "student",
    });
  }, [profile]);

  const validationMessage = useMemo(() => {
    if (!isArabicTripleName(form.full_name_ar)) return "اكتب الاسم الثلاثي بالعربية، بثلاثة أسماء على الأقل.";
    if (!isEnglishTripleName(form.full_name_en)) return "اكتب الاسم الثلاثي بالإنجليزية، بثلاثة أسماء على الأقل.";
    if (form.phone.trim().length < 8) return "أدخل رقم جوال صحيحًا.";
    return "";
  }, [form.full_name_ar, form.full_name_en, form.phone]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (validationMessage) throw new Error(validationMessage);
      const arabicName = form.full_name_ar.trim();
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: arabicName,
          full_name_ar: arabicName,
          full_name_en: form.full_name_en.trim(),
          national_id: form.national_id.trim() || null,
          nationality: form.nationality.trim() || null,
          date_of_birth: form.date_of_birth || null,
          education_level: form.education_level.trim() || null,
          phone: form.phone.trim(),
          gender: form.gender || null,
          user_type: form.user_type,
        })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["editable-profile", userId] }),
        queryClient.invalidateQueries({ queryKey: ["student-profile", userId] }),
      ]);
      toast.success("تم تحديث بياناتك");
      setOpen(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} className={buttonClassName}>
        <Pencil className="h-4 w-4" />
        تعديل البيانات
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>تعديل البيانات الشخصية</DialogTitle></DialogHeader>
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="الاسم الثلاثي بالعربية *">
                  <input className="input-base" value={form.full_name_ar} onChange={(event) => setForm({ ...form, full_name_ar: event.target.value })} />
                </Field>
                <Field label="الاسم الثلاثي بالإنجليزية *">
                  <input className="input-base" dir="ltr" value={form.full_name_en} onChange={(event) => setForm({ ...form, full_name_en: event.target.value })} />
                </Field>
                <Field label="رقم الجوال *">
                  <input className="input-base" dir="ltr" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                </Field>
                <Field label="نوع الحساب">
                  <select className="input-base" value={form.user_type} onChange={(event) => setForm({ ...form, user_type: event.target.value })}>
                    <option value="student">طالب</option>
                    <option value="visitor">زائر</option>
                  </select>
                </Field>
                <Field label="رقم الهوية">
                  <input className="input-base" dir="ltr" value={form.national_id} onChange={(event) => setForm({ ...form, national_id: event.target.value })} />
                </Field>
                <Field label="الجنسية">
                  <input className="input-base" value={form.nationality} onChange={(event) => setForm({ ...form, nationality: event.target.value })} />
                </Field>
                <Field label="تاريخ الميلاد">
                  <input type="date" className="input-base" value={form.date_of_birth} onChange={(event) => setForm({ ...form, date_of_birth: event.target.value })} />
                </Field>
                <Field label="المؤهل التعليمي">
                  <input className="input-base" value={form.education_level} onChange={(event) => setForm({ ...form, education_level: event.target.value })} />
                </Field>
                <Field label="الجنس">
                  <select className="input-base" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}>
                    <option value="">اختر</option>
                    <option value="female">أنثى</option>
                    <option value="male">ذكر</option>
                  </select>
                </Field>
              </div>
              {validationMessage && <p className="text-xs font-medium text-destructive">{validationMessage}</p>}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button type="button" onClick={() => saveMutation.mutate()} disabled={isLoading || Boolean(validationMessage) || saveMutation.isPending}>
              {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              حفظ التعديلات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProfileEditor;