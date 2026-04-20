import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2, Loader2, Upload, X, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

type SelectorItem = {
  id: string;
  course_id: string | null;
  custom_image_url: string | null;
  sort_order: number;
};

type Course = { id: string; title: string; image_url: string | null };

const fallbackImages = [
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80",
];

const AdminHomeSelector = () => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-home-selector"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_selector_items")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as SelectorItem[];
    },
  });

  const { data: courses } = useQuery({
    queryKey: ["admin-courses-min"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id,title,image_url")
        .order("sort_order");
      if (error) throw error;
      return data as Course[];
    },
  });

  const courseMap = new Map((courses || []).map((c) => [c.id, c]));
  const usedIds = new Set((items || []).map((i) => i.course_id));
  const availableCourses = (courses || []).filter((c) => !usedIds.has(c.id));

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-home-selector"] });
    qc.invalidateQueries({ queryKey: ["home_selector_items"] });
  };

  const addMut = useMutation({
    mutationFn: async () => {
      const nextOrder = (items?.length || 0) + 1;
      const { error } = await supabase.from("home_selector_items").insert({
        course_id: selectedCourseId,
        custom_image_url: imageUrl || null,
        sort_order: nextOrder,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تمت إضافة الدورة للمحدد التفاعلي");
      setOpen(false);
      setSelectedCourseId("");
      setImageUrl("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateImageMut = useMutation({
    mutationFn: async ({ id, url }: { id: string; url: string | null }) => {
      const { error } = await supabase
        .from("home_selector_items")
        .update({ custom_image_url: url })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تم تحديث الصورة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reorderMut = useMutation({
    mutationFn: async (ordered: SelectorItem[]) => {
      // Two-phase update to avoid any unique/transient conflicts:
      // 1) push all to negative temp values, 2) set final 1..N order
      for (let i = 0; i < ordered.length; i++) {
        const { error } = await supabase
          .from("home_selector_items")
          .update({ sort_order: -(i + 1) })
          .eq("id", ordered[i].id);
        if (error) throw error;
      }
      for (let i = 0; i < ordered.length; i++) {
        const { error } = await supabase
          .from("home_selector_items")
          .update({ sort_order: i + 1 })
          .eq("id", ordered[i].id);
        if (error) throw error;
      }
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("home_selector_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تم حذف العنصر");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleUpload = async (file: File, target: "new" | string) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `selector-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("course-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("course-images").getPublicUrl(path);
      if (target === "new") {
        setImageUrl(data.publicUrl);
      } else {
        await updateImageMut.mutateAsync({ id: target, url: data.publicUrl });
      }
      toast.success("تم رفع الصورة");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    if (!items) return;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= items.length) return;
    const next = [...items];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    reorderMut.mutate(next);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="font-bold text-lg">المحدد التفاعلي - الصفحة الرئيسية</h2>
          <p className="text-xs text-muted-foreground mt-1">
            اختر الدورات المعروضة في القسم التفاعلي وعدّل صورها وترتيبها
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          disabled={availableCourses.length === 0}
          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> إضافة دورة
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {items?.map((item, idx) => {
            const course = courseMap.get(item.course_id || "");
            const displayImg = item.custom_image_url || course?.image_url || fallbackImages[idx % fallbackImages.length];
            return (
              <div
                key={item.id}
                className="bg-card rounded-2xl border border-border overflow-hidden"
              >
                <div className="relative w-full h-40 bg-muted">
                  <img src={displayImg} alt="" className="w-full h-full object-cover" />
                  <div className="absolute top-2 right-2 flex gap-1">
                    <label className="bg-background/90 backdrop-blur rounded-lg p-2 cursor-pointer hover:bg-background">
                      {uploading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          e.target.files?.[0] && handleUpload(e.target.files[0], item.id)
                        }
                      />
                    </label>
                    {item.custom_image_url && (
                      <button
                        onClick={() => updateImageMut.mutate({ id: item.id, url: null })}
                        className="bg-background/90 backdrop-blur rounded-lg p-2 hover:bg-background"
                        title="إزالة الصورة المخصصة"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-3">
                  <p className="font-bold text-sm text-card-foreground line-clamp-1">
                    {course?.title || "دورة محذوفة"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    الترتيب: {item.sort_order}
                    {item.custom_image_url ? " • صورة مخصصة" : " • صورة الدورة الأصلية"}
                  </p>
                  <div className="flex gap-1 mt-2">
                    <button
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => move(idx, 1)}
                      disabled={idx === (items?.length || 0) - 1}
                      className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteMut.mutate(item.id)}
                      className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {items?.length === 0 && (
            <p className="md:col-span-2 p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
              لم تتم إضافة دورات بعد. اضغط "إضافة دورة" لاختيار الدورات المعروضة.
            </p>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة دورة للمحدد التفاعلي</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                اختر دورة
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="input-base"
              >
                <option value="">— اختر —</option>
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                صورة مخصصة (اختياري)
              </label>
              {imageUrl && (
                <div className="relative w-full h-32 mb-2 rounded-xl overflow-hidden bg-muted">
                  <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setImageUrl("")}
                    className="absolute top-2 left-2 bg-background/80 backdrop-blur rounded-full p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <label className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-dashed border-border cursor-pointer hover:bg-muted/50 text-sm text-muted-foreground">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? "جاري الرفع..." : "اختر صورة"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "new")}
                />
              </label>
              <p className="text-[11px] text-muted-foreground mt-1">
                إذا لم ترفع صورة، ستُستخدم صورة الدورة الأصلية
              </p>
            </div>
          </div>
          <DialogFooter>
            <button
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-lg border border-border text-sm"
            >
              إلغاء
            </button>
            <button
              onClick={() => addMut.mutate()}
              disabled={!selectedCourseId || addMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              إضافة
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminHomeSelector;
