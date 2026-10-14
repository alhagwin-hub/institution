import { useState } from "react";
import { motion } from "framer-motion";
import { Newspaper, X, Pencil, Plus, Check, EyeOff } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import ShaderHero from "@/components/ui/animated-shader-hero";
import { staggerContainer, fadeUp } from "@/components/PageTransition";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  iconFor, newsIcons, useNewsCategories, useNewsPosts, useNewsSettings,
  type NewsCategory, type NewsPost, type NewsSettings,
} from "@/lib/news";

type Props = {
  editable?: boolean;
  onEditPost?: (p: NewsPost) => void;
  onAddPost?: (categoryId: string) => void;
};

const XBtn = ({ onClick, title }: { onClick: () => void; title: string }) => (
  <button type="button" title={title} onClick={onClick}
    className="w-7 h-7 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow hover:opacity-90 shrink-0">
    <X className="w-4 h-4" />
  </button>
);
const EditBtn = ({ onClick }: { onClick: () => void }) => (
  <button type="button" title="تعديل" onClick={onClick}
    className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow hover:opacity-90 shrink-0">
    <Pencil className="w-3.5 h-3.5" />
  </button>
);

/** Inline editable text for a page setting. */
const EditableText = ({ value, field, editable, className, light }: {
  value: string; field: keyof NewsSettings; editable?: boolean; className?: string; light?: boolean;
}) => {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(value);
  if (!editable) return <span className={className}>{value}</span>;
  if (editing)
    return (
      <span className="inline-flex items-center gap-2">
        <Input value={v} onChange={(e) => setV(e.target.value)} className="h-9 text-foreground bg-background" />
        <Button size="sm" onClick={async () => {
          const { error } = await supabase.from("news_page_settings").update({ [field]: v } as Partial<NewsSettings>).eq("id", 1);
          if (error) return toast.error("تعذر الحفظ");
          qc.invalidateQueries({ queryKey: ["news_page_settings"] }); setEditing(false);
        }}><Check className="w-4 h-4" /></Button>
      </span>
    );
  return (
    <span className="inline-flex items-center gap-2">
      <span className={className}>{value || (light ? "(فارغ)" : "")}</span>
      <EditBtn onClick={() => { setV(value); setEditing(true); }} />
      {value && <XBtn title="حذف النص" onClick={async () => {
        if (!confirm("حذف هذا النص؟")) return;
        await supabase.from("news_page_settings").update({ [field]: "" } as Partial<NewsSettings>).eq("id", 1);
        qc.invalidateQueries({ queryKey: ["news_page_settings"] });
      }} />}
    </span>
  );
};

const CategoryEditor = ({ cat, onDone }: { cat?: NewsCategory; onDone: () => void }) => {
  const qc = useQueryClient();
  const [title, setTitle] = useState(cat?.title ?? "");
  const [desc, setDesc] = useState(cat?.description ?? "");
  const [icon, setIcon] = useState(cat?.icon ?? "Newspaper");
  const save = async () => {
    if (!title.trim()) return toast.error("اكتب اسم القسم");
    const row = { title: title.trim(), description: desc, icon };
    const { error } = cat
      ? await supabase.from("news_categories").update(row).eq("id", cat.id)
      : await supabase.from("news_categories").insert({ ...row, sort_order: Date.now() % 100000 });
    if (error) return toast.error("تعذر الحفظ");
    qc.invalidateQueries({ queryKey: ["news_categories"] }); toast.success("تم الحفظ"); onDone();
  };
  return (
    <div className="space-y-2">
      <Input placeholder="اسم القسم" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Textarea rows={2} placeholder="وصف القسم" value={desc} onChange={(e) => setDesc(e.target.value)} />
      <div className="flex flex-wrap gap-1">
        {Object.entries(newsIcons).map(([name, I]) => (
          <button key={name} type="button" onClick={() => setIcon(name)}
            className={`w-8 h-8 rounded-md flex items-center justify-center border ${icon === name ? "border-primary bg-primary-light" : "border-border"}`}>
            <I className="w-4 h-4 text-primary" />
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={save}>حفظ</Button>
        <Button size="sm" variant="outline" onClick={onDone}>إلغاء</Button>
      </div>
    </div>
  );
};

const NewsContent = ({ editable, onEditPost, onAddPost }: Props) => {
  const qc = useQueryClient();
  const { data: cats = [] } = useNewsCategories();
  const { data: s } = useNewsSettings();
  const { data: posts = [] } = useNewsPosts(!!editable);
  const [editingCat, setEditingCat] = useState<string | null>(null);

  const delCat = async (c: NewsCategory) => {
    const n = posts.filter((p) => p.category === c.id).length;
    if (!confirm(`حذف قسم «${c.title}»${n ? ` ومعه ${n} خبر` : ""}؟`)) return;
    await supabase.from("news_posts").delete().eq("category", c.id);
    await supabase.from("news_categories").delete().eq("id", c.id);
    qc.invalidateQueries({ queryKey: ["news_categories"] }); qc.invalidateQueries({ queryKey: ["news_posts"] });
  };
  const delPost = async (p: NewsPost) => {
    if (!confirm(`حذف خبر «${p.title}»؟`)) return;
    await supabase.from("news_posts").delete().eq("id", p.id);
    qc.invalidateQueries({ queryKey: ["news_posts"] });
  };

  return (
    <>
      <ShaderHero minHeightClass="min-h-[280px] md:min-h-[320px]" contentPaddingClass="py-12 md:py-16">
        <div className="text-center space-y-3">
          <h1 className="text-3xl md:text-5xl font-black text-white">
            <EditableText value={s?.hero_title ?? ""} field="hero_title" editable={editable} light />
          </h1>
          <p className="text-white/70 text-sm">
            <EditableText value={s?.hero_subtitle ?? ""} field="hero_subtitle" editable={editable} light />
          </p>
        </div>
      </ShaderHero>
      <div className="container py-16 flex-1">
        <div className="flex items-center gap-2 mb-6">
          <Newspaper className="w-5 h-5 text-primary" />
          <h2 className="text-2xl font-black text-foreground">
            <EditableText value={s?.section_title ?? ""} field="section_title" editable={editable} light />
          </h2>
        </div>
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {cats.map((c) => {
            const Icon = iconFor(c.icon);
            const list = posts.filter((p) => p.category === c.id);
            return (
              <motion.div key={c.id} id={c.id} variants={fadeUp} className="card-modern p-7 scroll-mt-28 relative">
                {editable && editingCat !== c.id && (
                  <div className="absolute top-3 left-3 flex gap-1">
                    <EditBtn onClick={() => setEditingCat(c.id)} />
                    <XBtn title="حذف القسم" onClick={() => delCat(c)} />
                  </div>
                )}
                {editingCat === c.id ? (
                  <CategoryEditor cat={c} onDone={() => setEditingCat(null)} />
                ) : (
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div className={editable ? "pe-16" : ""}>
                      <h3 className="text-lg font-bold text-card-foreground">{c.title}</h3>
                      <p className="text-muted-foreground text-xs mt-1">{c.description}</p>
                    </div>
                  </div>
                )}
                <div className="mt-4 space-y-4">
                  {list.length === 0 && <p className="text-muted-foreground text-xs">لا توجد أخبار منشورة بعد.</p>}
                  {list.map((p) => (
                    <article key={p.id} className="border-t pt-4 relative">
                      {editable && (
                        <div className="absolute top-4 left-0 flex gap-1 z-10">
                          <EditBtn onClick={() => onEditPost?.(p)} />
                          <XBtn title="حذف الخبر" onClick={() => delPost(p)} />
                        </div>
                      )}
                      {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-44 object-cover rounded-lg mb-3" loading="lazy" />}
                      {editable && !p.is_published && <div className="text-xs text-destructive flex items-center gap-1"><EyeOff className="w-3 h-3" /> مخفي عن الزوار</div>}
                      {p.event_date && <div className="text-xs text-primary">{p.event_date}</div>}
                      <h4 className="font-bold text-card-foreground">{p.title}</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-line mt-1">{p.body}</p>
                    </article>
                  ))}
                  {editable && (
                    <Button size="sm" variant="outline" onClick={() => onAddPost?.(c.id)}><Plus className="w-4 h-4 ms-1" /> إضافة خبر هنا</Button>
                  )}
                </div>
              </motion.div>
            );
          })}
          {editable && (
            <div className="card-modern p-7 border-dashed">
              {editingCat === "new" ? (
                <CategoryEditor onDone={() => setEditingCat(null)} />
              ) : (
                <button type="button" onClick={() => setEditingCat("new")} className="w-full h-full min-h-24 flex items-center justify-center gap-2 text-primary font-semibold">
                  <Plus className="w-5 h-5" /> إضافة قسم جديد
                </button>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </>
  );
};

export default NewsContent;
