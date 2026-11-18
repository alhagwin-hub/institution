import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserRoles } from "@/lib/roles";
import { useNewsCategories } from "@/lib/news";
import NewsContent from "@/components/news/NewsContent";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { LogOut, Plus, Pencil, Trash2, Eye, EyeOff, Newspaper, Loader2 } from "lucide-react";

type Post = {
  id: string; category: string; title: string; body: string; image_url: string | null;
  event_date: string | null; is_published: boolean; created_at: string;
};
const empty = { id: "", category: "", title: "", body: "", image_url: null as string | null, event_date: "", is_published: true };

const MarketingDashboard = () => {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState<typeof empty | null>(null);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"preview" | "list">("preview");
  const { data: csrItems = [] } = useNewsCategories();
  const qc = useQueryClient();

  const load = async () => {
    const { data } = await supabase.from("news_posts").select("*").order("created_at", { ascending: false });
    setPosts((data as Post[]) ?? []);
    qc.invalidateQueries({ queryKey: ["news_posts"] });
  };

  useEffect(() => {
    (async () => {
      const roles = await getCurrentUserRoles();
      if (!roles.includes("marketing") && !roles.includes("admin")) { navigate("/admin-login"); return; }
      setReady(true); load();
    })();
  }, []);

  const upload = async (file: File) => {
    const path = `news/${crypto.randomUUID()}-${file.name.replace(/[^\w.]/g, "_")}`;
    const { error } = await supabase.storage.from("course-images").upload(path, file);
    if (error) return toast.error("تعذر رفع الصورة");
    const { data } = supabase.storage.from("course-images").getPublicUrl(path);
    setForm((f) => f && { ...f, image_url: data.publicUrl });
  };

  const save = async () => {
    if (!form || !form.title.trim()) return toast.error("اكتب عنوان الخبر");
    if (!form.category) return toast.error("اختر القسم");
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const row = { category: form.category, title: form.title.trim(), body: form.body, image_url: form.image_url,
      event_date: form.event_date || null, is_published: form.is_published };
    const { error } = form.id
      ? await supabase.from("news_posts").update(row).eq("id", form.id)
      : await supabase.from("news_posts").insert({ ...row, created_by: user?.id });
    setSaving(false);
    if (error) return toast.error("تعذر الحفظ");
    toast.success("تم الحفظ"); setForm(null); load();
  };

  const remove = async (id: string) => {
    if (!confirm("هل تريد حذف الخبر؟")) return;
    await supabase.from("news_posts").delete().eq("id", id); load();
  };
  const toggle = async (p: Post) => {
    await supabase.from("news_posts").update({ is_published: !p.is_published }).eq("id", p.id); load();
  };

  const postForm = form && (
          <div className="card-modern p-6 space-y-3">
            <h2 className="font-bold">{form.id ? "تعديل الخبر" : "خبر جديد"}</h2>
            <select className="w-full border rounded-md p-2 bg-background" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="" disabled>اختر القسم</option>
              {csrItems.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <Input placeholder="عنوان الخبر" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Textarea rows={5} placeholder="تفاصيل الخبر" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            <div className="flex flex-wrap gap-3 items-center">
              <label className="text-sm">التاريخ <Input type="date" value={form.event_date ?? ""} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></label>
              <label className="text-sm">الصورة <Input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.is_published} onCheckedChange={(v) => setForm({ ...form, is_published: v })} /> منشور للزوار</label>
            </div>
            {form.image_url && <img src={form.image_url} alt="" className="h-32 rounded-lg object-cover" />}
            <div className="flex gap-2">
              <Button onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 animate-spin ms-1" />}حفظ</Button>
              <Button variant="outline" onClick={() => setForm(null)}>إلغاء</Button>
            </div>
          </div>
  );

  if (!ready) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;
  const shown = filter === "all" ? posts : posts.filter((p) => p.category === filter);
  const label = (c: string) => csrItems.find((i) => i.id === c)?.title ?? c;

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container flex flex-wrap items-center justify-between gap-2 py-4">
          <div className="flex items-center gap-2"><Newspaper className="text-primary" /><h1 className="font-black text-lg">لوحة التسويق والمبيعات</h1></div>
          <Button variant="outline" size="sm" onClick={async () => { await supabase.auth.signOut(); navigate("/admin-login"); }}>
            <LogOut className="w-4 h-4 ms-1" /> خروج
          </Button>
        </div>
      </header>
      <div className="container pt-6 flex flex-wrap gap-2">
        <Button variant={tab === "preview" ? "default" : "outline"} onClick={() => setTab("preview")}>معاينة الصفحة وتعديلها</Button>
        <Button variant={tab === "list" ? "default" : "outline"} onClick={() => setTab("list")}>قائمة الأخبار</Button>
      </div>
      {form && <div className="container pt-6">{postForm}</div>}
      {tab === "preview" && (
        <div className="container py-6">
          <p className="text-sm text-muted-foreground mb-3">هذي نفس صفحة الأخبار كما يراها الزوار. اضغط ✏️ للتعديل أو ✕ للحذف.</p>
          <div className="rounded-2xl border overflow-hidden">
            <NewsContent
              editable
              onEditPost={(p) => { setForm({ ...p, event_date: p.event_date ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              onAddPost={(cat) => { setForm({ ...empty, category: cat }); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            />
          </div>
        </div>
      )}
      {tab === "list" && <main className="container py-8 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <Stat label="كل الأخبار" n={posts.length} />
          {csrItems.map((c) => <Stat key={c.id} label={c.title} n={posts.filter((p) => p.category === c.id).length} />)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>الكل</Button>
          {csrItems.map((c) => <Button key={c.id} size="sm" variant={filter === c.id ? "default" : "outline"} onClick={() => setFilter(c.id)}>{c.title}</Button>)}
          <Button className="ms-auto" onClick={() => setForm({ ...empty, category: filter === "all" ? empty.category : filter })}><Plus className="w-4 h-4 ms-1" /> خبر جديد</Button>
        </div>


        <div className="grid md:grid-cols-2 gap-4">
          {shown.length === 0 && <p className="text-muted-foreground text-sm">لا توجد أخبار.</p>}
          {shown.map((p) => (
            <div key={p.id} className="card-modern p-4 flex gap-4">
              {p.image_url && <img src={p.image_url} alt="" className="w-24 h-24 rounded-lg object-cover shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="text-xs text-primary font-semibold">{label(p.category)} {p.event_date && `· ${p.event_date}`}</div>
                <h3 className="font-bold truncate">{p.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">{p.body}</p>
                <div className="flex gap-1 mt-2">
                  <Button size="sm" variant="outline" onClick={() => toggle(p)}>{p.is_published ? <><Eye className="w-3 h-3 ms-1" />منشور</> : <><EyeOff className="w-3 h-3 ms-1" />مخفي</>}</Button>
                  <Button size="sm" variant="outline" onClick={() => setForm({ ...p, event_date: p.event_date ?? "" })}><Pencil className="w-3 h-3" /></Button>
                  <Button size="sm" variant="outline" onClick={() => remove(p.id)}><Trash2 className="w-3 h-3 text-destructive" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>}
    </div>
  );
};

const Stat = ({ label, n }: { label: string; n: number }) => (
  <div className="card-modern p-3 text-center"><div className="text-2xl font-black text-primary">{n}</div><div className="text-xs text-muted-foreground">{label}</div></div>
);

export default MarketingDashboard;
