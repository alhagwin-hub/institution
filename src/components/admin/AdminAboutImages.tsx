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

type AboutImage = {
  id: string;
  image_url: string;
  alt: string;
  sort_order: number;
};

const AdminAboutImages = () => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-about-images"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("about_stack_images")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as AboutImage[];
    },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-about-images"] });
    qc.invalidateQueries({ queryKey: ["about_stack_images"] });
  };

  const addMut = useMutation({
    mutationFn: async () => {
      if (!imageUrl) throw new Error("ارفع صورة أولاً");
      const nextOrder = (items?.length || 0) + 1;
      const { error } = await supabase.from("about_stack_images").insert({
        image_url: imageUrl,
        alt: alt || "صورة",
        sort_order: nextOrder,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تمت إضافة الصورة");
      setOpen(false);
      setImageUrl("");
      setAlt("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reorderMut = useMutation({
    mutationFn: async (ordered: AboutImage[]) => {
      for (let i = 0; i < ordered.length; i++) {
        const { error } = await supabase
          .from("about_stack_images")
          .update({ sort_order: -(i + 1) })
          .eq("id", ordered[i].id);
        if (error) throw error;
      }
      for (let i = 0; i < ordered.length; i++) {
        const { error } = await supabase
          .from("about_stack_images")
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
      const { error } = await supabase.from("about_stack_images").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تم حذف الصورة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `about-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("course-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("course-images").getPublicUrl(path);
      setImageUrl(data.publicUrl);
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
          <h2 className="font-bold text-lg">صور قسم "من نحن"</h2>
          <p className="text-xs text-muted-foreground mt-1">
            أضف وعدّل صور الستاك التفاعلي في صفحة من نحن
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
        >
          <Plus className="w-4 h-4" /> إضافة صورة
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {items?.map((item, idx) => (
            <div key={item.id} className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="relative w-full h-40 bg-muted">
                <img src={item.image_url} alt={item.alt} className="w-full h-full object-cover" />
              </div>
              <div className="p-3">
                <p className="font-bold text-sm text-card-foreground line-clamp-1">{item.alt}</p>
                <p className="text-[11px] text-muted-foreground mt-1">الترتيب: {item.sort_order}</p>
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
          ))}
          {items?.length === 0 && (
            <p className="md:col-span-2 lg:col-span-3 p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
              لم تتم إضافة صور بعد. اضغط "إضافة صورة" للبدء.
            </p>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة صورة للستاك</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                الصورة
              </label>
              {imageUrl && (
                <div className="relative w-full h-40 mb-2 rounded-xl overflow-hidden bg-muted">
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
                  onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                />
              </label>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                الوصف (نص بديل)
              </label>
              <input
                type="text"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="مثال: تدريب عملي"
                className="input-base"
              />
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
              disabled={!imageUrl || addMut.isPending}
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

export default AdminAboutImages;
