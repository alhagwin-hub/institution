import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Pencil, Trash2, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Category = { id: string; name: string };
type Course = {
  id: string;
  title: string;
  category_id: string | null;
  duration: string | null;
  price: string | null;
  description: string | null;
  image_url: string | null;
  manual_payment_url: string | null;
  sort_order: number;
};

const empty = {
  title: "",
  category_id: "",
  duration: "",
  price: "",
  description: "",
  image_url: "",
  manual_payment_url: "",
  sort_order: 0,
};

const AdminCourses = () => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState({ ...empty });
  const [uploading, setUploading] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const { data: courses, isLoading } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data as Course[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id,name")
        .order("sort_order");
      if (error) throw error;
      return data as Category[];
    },
  });

  const catMap = new Map((categories || []).map((c) => [c.id, c.name]));

  const upsertMut = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title,
        category_id: form.category_id || null,
        duration: form.duration || null,
        price: form.price || null,
        description: form.description || null,
        image_url: form.image_url || null,
        manual_payment_url: form.manual_payment_url || null,
        sort_order: form.sort_order,
      };
      if (editing) {
        const { error } = await supabase
          .from("courses")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("courses").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      qc.invalidateQueries({ queryKey: ["courses"] });
      toast.success(editing ? "تم تحديث الدورة" : "تم إضافة الدورة");
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      qc.invalidateQueries({ queryKey: ["courses"] });
      toast.success("تم حذف الدورة");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...empty, sort_order: (courses?.length || 0) + 1 });
    setOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setForm({
      title: c.title,
      category_id: c.category_id || "",
      duration: c.duration || "",
      price: c.price || "",
      description: c.description || "",
      image_url: c.image_url || "",
      manual_payment_url: c.manual_payment_url || "",
      sort_order: c.sort_order,
    });
    setOpen(true);
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("course-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("course-images").getPublicUrl(path);
      setForm((f) => ({ ...f, image_url: data.publicUrl }));
      toast.success("تم رفع الصورة");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-bold text-lg">الدورات</h2>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
        >
          <Plus className="w-4 h-4" /> دورة جديدة
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses?.map((c) => (
            <div
              key={c.id}
              className="bg-card rounded-2xl border border-border overflow-hidden flex"
            >
              <div className="w-24 h-auto shrink-0 bg-muted">
                {c.image_url ? (
                  <img src={c.image_url} alt={c.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full gradient-hero" />
                )}
              </div>
              <div className="flex-1 p-3 min-w-0">
                <p className="font-bold text-sm text-card-foreground line-clamp-1">{c.title}</p>
                <p className="text-xs text-primary mt-0.5">
                  {catMap.get(c.category_id || "") || "بدون تصنيف"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {c.duration} • {c.price}
                </p>
                <div className="flex gap-1 mt-2">
                  <button
                    onClick={() => openEdit(c)}
                    className="p-1.5 rounded-lg hover:bg-muted text-primary"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setToDelete(c.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {courses?.length === 0 && (
            <p className="md:col-span-2 p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
              لا توجد دورات
            </p>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل دورة" : "دورة جديدة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="اسم الدورة">
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-base"
              />
            </Field>
            <Field label="التصنيف">
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="input-base"
              >
                <option value="">— بدون —</option>
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="المدة">
                <input
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="input-base"
                  placeholder="3 أشهر"
                />
              </Field>
              <Field label="السعر">
                <input
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="input-base"
                  placeholder="١٬٠٠٠ ر.س"
                />
              </Field>
            </div>
            <Field label="الوصف">
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                className="input-base"
              />
            </Field>
            <Field label="رابط الدفع اليدوي">
              <input
                value={form.manual_payment_url}
                onChange={(e) => setForm({ ...form, manual_payment_url: e.target.value })}
                className="input-base"
                dir="ltr"
                placeholder="https://..."
              />
            </Field>
            <Field label="الترتيب">
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                className="input-base"
              />
            </Field>
            <Field label="صورة الدورة">
              {form.image_url && (
                <div className="relative w-full h-32 mb-2 rounded-xl overflow-hidden bg-muted">
                  <img src={form.image_url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setForm({ ...form, image_url: "" })}
                    className="absolute top-2 left-2 bg-background/80 backdrop-blur rounded-full p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <label className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-dashed border-border cursor-pointer hover:bg-muted/50 text-sm text-muted-foreground">
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {uploading ? "جاري الرفع..." : "اختر صورة"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                />
              </label>
            </Field>
          </div>
          <DialogFooter>
            <button
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-lg border border-border text-sm"
            >
              إلغاء
            </button>
            <button
              onClick={() => upsertMut.mutate()}
              disabled={!form.title || upsertMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              حفظ
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف الدورة؟</AlertDialogTitle>
            <AlertDialogDescription>لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={() => toDelete && deleteMut.mutate(toDelete)}>
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

export default AdminCourses;
