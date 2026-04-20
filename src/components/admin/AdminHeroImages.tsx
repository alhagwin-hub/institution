import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Save, Upload, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import heroFallback1 from "@/assets/hero-institute.jpg";

const HeroImageField = ({
  label,
  value,
  onChange,
  fallback,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  fallback: string;
}) => {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `hero-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("course-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("course-images").getPublicUrl(path);
      onChange(data.publicUrl);
      toast.success("تم رفع الصورة");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground block mb-2">
        {label}
      </label>
      <div className="flex gap-3 items-start">
        <div className="w-32 h-32 rounded-xl overflow-hidden bg-muted ring-1 ring-border shrink-0 flex items-center justify-center">
          {value || fallback ? (
            <img
              src={value || fallback}
              alt={label}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="رابط الصورة..."
            className="input-base text-xs"
            dir="ltr"
          />
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-2 rounded-lg border border-border hover:bg-muted transition-colors">
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            رفع صورة جديدة
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
};

const AdminHeroImages = () => {
  const qc = useQueryClient();
  const [img1, setImg1] = useState("");
  const [img2, setImg2] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-hero-images"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .in("key", ["hero_image_1", "hero_image_2"]);
      if (error) throw error;
      const map: Record<string, string> = {};
      (data || []).forEach((r: { key: string; value: string | null }) => {
        map[r.key] = r.value || "";
      });
      return map;
    },
  });

  useEffect(() => {
    if (data) {
      setImg1(data.hero_image_1 || "");
      setImg2(data.hero_image_2 || "");
    }
  }, [data]);

  const saveMut = useMutation({
    mutationFn: async () => {
      const updates = [
        { key: "hero_image_1", value: img1 },
        { key: "hero_image_2", value: img2 },
      ];
      for (const u of updates) {
        const { error } = await supabase
          .from("site_settings")
          .upsert(u, { onConflict: "key" });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-hero-images"] });
      qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("تم حفظ صور الهيرو");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading)
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="max-w-2xl">
      <h2 className="font-bold text-lg mb-2">صور الشاشة الرئيسية (الهيرو)</h2>
      <p className="text-xs text-muted-foreground mb-5">
        تظهر هاتان الصورتان كبطاقتَين متراكبتَين في أعلى الصفحة الرئيسية. يفضل صور بأبعاد عمودية أو مربعة بجودة عالية.
      </p>
      <div className="bg-card rounded-2xl border border-border p-6 space-y-6">
        <HeroImageField
          label="الصورة الأولى (البطاقة الخلفية)"
          value={img1}
          onChange={setImg1}
          fallback={heroFallback1}
        />
        <HeroImageField
          label="الصورة الثانية (البطاقة الأمامية)"
          value={img2}
          onChange={setImg2}
          fallback={heroFallback1}
        />
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending}
          className="inline-flex items-center gap-2 gradient-primary text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          حفظ التغييرات
        </button>
      </div>
    </div>
  );
};

export default AdminHeroImages;
