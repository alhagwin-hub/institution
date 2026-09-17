import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type Profile = {
  user_id: string;
  full_name: string | null;
  full_name_ar: string | null;
  full_name_en: string | null;
  national_id: string | null;
  nationality: string | null;
  date_of_birth: string | null;
  education_level: string | null;
  phone: string | null;
  gender: string | null;
};

const REQUIRED: (keyof Profile)[] = [
  "full_name_ar", "national_id", "nationality", "date_of_birth", "education_level", "phone", "gender",
];

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const StudentProfileGate = ({ profile }: { profile: Profile | null | undefined }) => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Profile>>({});

  useEffect(() => {
    if (profile) {
      setForm({
        full_name_ar: profile.full_name_ar || profile.full_name || "",
        full_name_en: profile.full_name_en || "",
        national_id: profile.national_id || "",
        nationality: profile.nationality || "",
        date_of_birth: profile.date_of_birth || "",
        education_level: profile.education_level || "",
        phone: profile.phone || "",
        gender: profile.gender || "",
      });
    }
  }, [profile]);

  const missing = profile ? REQUIRED.filter((k) => !profile[k]) : [];

  const saveMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name_ar: (form.full_name_ar || "").trim() || null,
          full_name_en: (form.full_name_en || "").trim() || null,
          national_id: (form.national_id || "").trim() || null,
          nationality: (form.nationality || "").trim() || null,
          date_of_birth: form.date_of_birth || null,
          education_level: (form.education_level || "").trim() || null,
          phone: (form.phone || "").trim() || "",
          gender: form.gender || null,
        })
        .eq("user_id", profile!.user_id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student-profile", profile?.user_id] });
      toast.success("تم حفظ بياناتك بالكامل");
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!profile || missing.length === 0) return null;

  const canSave = REQUIRED.every((k) => String(form[k] || "").trim() !== "");

  return (
    <>
      <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
        <p className="text-xs text-amber-800 flex-1">
          بياناتك غير مكتملة. يلزم استكمال البيانات الشخصية قبل الانضمام للشعبة أو استخراج الشهادة.
        </p>
        <button
          onClick={() => setOpen(true)}
          className="shrink-0 inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl"
        >
          <UserCheck className="w-4 h-4" /> استكمال البيانات
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>استكمال البيانات الشخصية</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Field label="الاسم الكامل بالعربية">
              <input value={form.full_name_ar || ""} onChange={(e) => setForm({ ...form, full_name_ar: e.target.value })} className="input-base" />
            </Field>
            <Field label="الاسم بالإنجليزية (اختياري)">
              <input value={form.full_name_en || ""} onChange={(e) => setForm({ ...form, full_name_en: e.target.value })} className="input-base" />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="رقم الهوية">
                <input value={form.national_id || ""} onChange={(e) => setForm({ ...form, national_id: e.target.value })} className="input-base" />
              </Field>
              <Field label="الجنسية">
                <input value={form.nationality || ""} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="input-base" />
              </Field>
              <Field label="تاريخ الميلاد">
                <input type="date" value={form.date_of_birth || ""} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} className="input-base" />
              </Field>
              <Field label="المؤهل التعليمي">
                <input value={form.education_level || ""} onChange={(e) => setForm({ ...form, education_level: e.target.value })} className="input-base" />
              </Field>
              <Field label="رقم الجوال">
                <input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-base" />
              </Field>
              <Field label="الجنس">
                <select value={form.gender || ""} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="input-base">
                  <option value="">اختر</option>
                  <option value="female">أنثى</option>
                  <option value="male">ذكر</option>
                </select>
              </Field>
            </div>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">لاحقًا</button>
            <button
              onClick={() => saveMut.mutate()}
              disabled={!canSave || saveMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {saveMut.isPending ? "جارٍ الحفظ…" : "حفظ البيانات"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default StudentProfileGate;
