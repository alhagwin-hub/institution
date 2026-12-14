import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Save, Upload, Building2, CalendarDays, BookOpen, Image as ImageIcon, Palette, RotateCcw, Check } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminSchedule from "@/components/admin/AdminSchedule";
import AdminCourses from "@/components/admin/AdminCourses";
import { INSTITUTE_DEFAULTS } from "@/hooks/useInstituteInfo";
import logoFallback from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { applyThemeColor, DEFAULT_THEME_COLOR, isThemeColor } from "@/lib/theme";

const FIELDS: { key: string; label: string; dir?: "ltr" | "rtl"; placeholder?: string }[] = [
  { key: "site_name", label: "اسم المعهد" },
  { key: "site_tagline", label: "الشعار / العنوان الفرعي" },
  { key: "institute_address", label: "العنوان" },
  { key: "institute_phone", label: "رقم الهاتف", dir: "ltr", placeholder: "+966559469814" },
  { key: "institute_mobile", label: "رقم الجوال", dir: "ltr", placeholder: "0559469814" },
  { key: "institute_whatsapp", label: "رقم واتساب (بدون +)", dir: "ltr", placeholder: "966559469814" },
  { key: "institute_email", label: "البريد الإلكتروني", dir: "ltr" },
  { key: "institute_hours", label: "أوقات العمل" },
  { key: "institute_twitter", label: "رابط تويتر (X)", dir: "ltr" },
  { key: "institute_instagram", label: "رابط إنستغرام", dir: "ltr" },
];

const InstituteInfoForm = () => {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*");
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
      const next: Record<string, string> = {};
      FIELDS.forEach((f) => {
        next[f.key] = data[f.key] ?? (INSTITUTE_DEFAULTS as Record<string, string>)[f.key] ?? "";
      });
      next.institute_logo_url = data.institute_logo_url || "";
      setValues(next);
    }
  }, [data]);

  const set = (k: string, v: string) => setValues((p) => ({ ...p, [k]: v }));

  const handleLogoUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `logo-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage
        .from("course-images")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("course-images").getPublicUrl(path);
      set("institute_logo_url", data.publicUrl);
      toast.success("تم رفع الشعار");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      const keys = [...FIELDS.map((f) => f.key), "institute_logo_url"];
      for (const key of keys) {
        const { error } = await supabase
          .from("site_settings")
          .upsert({ key, value: values[key] ?? "" }, { onConflict: "key" });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
      qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("تم حفظ إعدادات المعهد");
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
      <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2">شعار المعهد</label>
          <div className="flex gap-3 items-start">
            <div className="w-28 h-28 rounded-xl overflow-hidden bg-muted ring-1 ring-border shrink-0 flex items-center justify-center">
              {values.institute_logo_url || logoFallback ? (
                <img
                  src={values.institute_logo_url || logoFallback}
                  alt="شعار المعهد"
                  className="w-full h-full object-contain"
                />
              ) : (
                <ImageIcon className="w-6 h-6 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <input
                value={values.institute_logo_url || ""}
                onChange={(e) => set("institute_logo_url", e.target.value)}
                placeholder="رابط الشعار..."
                className="input-base text-xs"
                dir="ltr"
              />
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-2 rounded-lg border border-border hover:bg-muted transition-colors">
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                رفع شعار جديد
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{f.label}</label>
              <input
                value={values[f.key] ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
                placeholder={f.placeholder}
                dir={f.dir}
                className="input-base"
              />
            </div>
          ))}
        </div>

        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending}
          className="inline-flex items-center gap-2 gradient-primary text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
        >
          {saveMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ التغييرات
        </button>
      </div>
    </div>
  );
};

const COLOR_PRESETS = [
  { name: "ألوان الموقع السابقة", value: DEFAULT_THEME_COLOR, swatch: "theme-swatch-cyan" },
  { name: "الأخضر", value: "#1f8f63", swatch: "theme-swatch-green" },
  { name: "الأزرق", value: "#2563eb", swatch: "theme-swatch-blue" },
  { name: "الأحمر", value: "#d12f4c", swatch: "theme-swatch-red" },
  { name: "البنفسجي", value: "#7c35db", swatch: "theme-swatch-violet" },
  { name: "الذهبي", value: "#ce8b09", swatch: "theme-swatch-gold" },
];

const SiteColorsForm = () => {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-theme-color"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "theme_primary_color")
        .maybeSingle();
      if (error) throw error;
      return data?.value && isThemeColor(data.value) ? data.value : DEFAULT_THEME_COLOR;
    },
  });
  const [color, setColor] = useState(DEFAULT_THEME_COLOR);

  useEffect(() => {
    if (data) setColor(data);
  }, [data]);

  useEffect(() => {
    applyThemeColor(color);
  }, [color]);

  useEffect(() => () => applyThemeColor(data || DEFAULT_THEME_COLOR), [data]);

  const saveMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("site_settings")
        .upsert({ key: "theme_primary_color", value: color }, { onConflict: "key" });
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["site_settings"] }),
        qc.invalidateQueries({ queryKey: ["admin-theme-color"] }),
      ]);
      toast.success("تم تطبيق لون الموقع وحفظه");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="max-w-2xl space-y-5">
      <div className="bg-card rounded-lg border border-border p-6 space-y-6">
        <div>
          <h3 className="font-bold text-base">لون هوية الموقع</h3>
          <p className="text-sm text-muted-foreground mt-1">يُطبّق اللون على الأزرار والروابط والحواف والخلفيات المتدرجة في جميع الصفحات.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
          <label className="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-primary cursor-pointer shadow-sm shrink-0" title="اختيار لون مخصص">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="absolute inset-[-10px] w-28 h-28 cursor-pointer"
              aria-label="اختيار لون الموقع"
            />
          </label>
          <div className="flex-1">
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">رمز اللون</label>
            <input
              value={color}
              onChange={(e) => {
                const next = e.target.value;
                setColor(next);
                if (isThemeColor(next)) applyThemeColor(next);
              }}
              dir="ltr"
              maxLength={7}
              className="input-base font-mono"
            />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-3">الألوان السابقة والجاهزة</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {COLOR_PRESETS.map((preset) => (
              <Button
                key={preset.value}
                type="button"
                variant="outline"
                onClick={() => setColor(preset.value)}
                className="h-auto justify-start gap-2.5 p-2.5 hover:border-primary"
                aria-pressed={color.toLowerCase() === preset.value}
              >
                <span className={`w-6 h-6 rounded-full shrink-0 ${preset.swatch}`} />
                <span>{preset.name}</span>
                {color.toLowerCase() === preset.value && <Check className="w-4 h-4 text-primary me-auto" />}
              </Button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border overflow-hidden">
          <div className="gradient-hero p-5 text-primary-foreground">
            <p className="font-bold">معاينة اللون الجديد</p>
            <p className="text-sm opacity-90 mt-1">ستظهر الهوية بهذا اللون في كامل الموقع.</p>
          </div>
          <div className="p-4 bg-muted/40 flex items-center gap-3 flex-wrap">
            <Button type="button">زر رئيسي</Button>
            <span className="text-primary font-bold text-sm">رابط بلون الهوية</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending || !isThemeColor(color)}>
            {saveMut.isPending ? <Loader2 className="animate-spin" /> : <Save />}
            حفظ وتطبيق اللون
          </Button>
          <Button type="button" variant="outline" onClick={() => setColor(DEFAULT_THEME_COLOR)}>
            <RotateCcw />
            استعادة ألوان الموقع السابقة
          </Button>
        </div>
      </div>
    </div>
  );
};

const AdminSettings = () => (
  <div>
    <h2 className="font-bold text-lg mb-5">إعدادات المعهد</h2>
    <Tabs defaultValue="info" className="w-full">
      <TabsList className="mb-6 flex flex-wrap w-full h-auto gap-1 max-w-2xl">
        <TabsTrigger value="info" className="gap-2 flex-1 min-w-[130px]">
          <Building2 className="w-4 h-4" />
          <span>بيانات المعهد</span>
        </TabsTrigger>
        <TabsTrigger value="calendar" className="gap-2 flex-1 min-w-[130px]">
          <CalendarDays className="w-4 h-4" />
          <span>تقويم الدورات</span>
        </TabsTrigger>
        <TabsTrigger value="curricula" className="gap-2 flex-1 min-w-[130px]">
          <BookOpen className="w-4 h-4" />
          <span>المناهج والدورات</span>
        </TabsTrigger>
        <TabsTrigger value="colors" className="gap-2 flex-1 min-w-[130px]">
          <Palette className="w-4 h-4" />
          <span>ألوان الموقع</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="info">
        <InstituteInfoForm />
      </TabsContent>
      <TabsContent value="calendar">
        <AdminSchedule />
      </TabsContent>
      <TabsContent value="curricula">
        <AdminCourses />
      </TabsContent>
      <TabsContent value="colors">
        <SiteColorsForm />
      </TabsContent>
    </Tabs>
  </div>
);

export default AdminSettings;
