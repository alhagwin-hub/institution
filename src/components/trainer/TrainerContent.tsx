import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2, CalendarRange, FileText, Megaphone, Star, TrendingUp, FolderTree } from "lucide-react";
import ContentLibrary from "@/components/content/ContentLibrary";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { MaterialLink } from "@/components/MaterialLink";
import { SafeAudio } from "@/components/common/TaskMedia";
import { COURSE_MATERIAL_ACCEPT, courseMaterialError, uploadCourseMaterial } from "@/lib/courseMaterials";

type SectionLite = { id: string; name: string; course_id: string; courses?: { title: string } | null };

const SKILLS = ["الاستماع", "المحادثة", "القراءة", "الكتابة", "القواعد", "المفردات"];

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const Card = ({ title, icon: Icon, action, children }: { title: string; icon: any; action?: React.ReactNode; children: React.ReactNode }) => (
  <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-bold text-sm inline-flex items-center gap-2"><Icon className="w-4 h-4 text-primary" /> {title}</h3>
      {action}
    </div>
    {children}
  </div>
);

const AddButton = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <button onClick={onClick} className="inline-flex items-center gap-1.5 gradient-primary text-white text-[11px] font-bold px-3 py-2 rounded-xl">
    <Plus className="w-3.5 h-3.5" /> {label}
  </button>
);

const FilePicker = ({
  label,
  attached,
  busy,
  percent,
  onPick,
}: {
  label: string;
  attached: string;
  busy: boolean;
  percent?: number | null;
  onPick: (file: File | null) => void;
}) => (
  <Field label={label}>
    <input
      type="file"
      accept={COURSE_MATERIAL_ACCEPT}
      className="input-base text-xs"
      disabled={busy}
      onChange={(e) => {
        const file = e.target.files?.[0] ?? null;
        e.target.value = "";
        onPick(file);
      }}
    />
    {busy && <p className="text-[11px] text-muted-foreground mt-1">جارٍ رفع الملف{percent != null ? ` ${percent}%` : ""}… لا تغلق الصفحة</p>}
    {!busy && attached && <p className="text-[11px] font-bold text-primary mt-1">المرفق: {attached}</p>}
  </Field>
);

const TrainerContent = ({ userId, sections }: { userId: string; sections: SectionLite[] }) => {
  const qc = useQueryClient();
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const active = sectionId || sections[0]?.id || "";
  const [dialog, setDialog] = useState<null | "plan" | "worksheet" | "announcement" | "highlight" | "progress">(null);
  const [fileBusy, setFileBusy] = useState<"" | "plan" | "sheet">("");
  const [filePercent, setFilePercent] = useState<number | null>(null);

  const [plan, setPlan] = useState({ day_date: "", day_label: "", title: "", content: "", file_url: "", file_name: "" });
  const [sheet, setSheet] = useState({ title: "", level: "", audience: "adults", source: "", description: "", file_url: "", link_url: "", audio_url: "", file_path: "", file_name: "" });
  const [ann, setAnn] = useState({ title: "", body: "" });
  const [hl, setHl] = useState({ user_id: "", reason: "" });
  const [prog, setProg] = useState({ user_id: "", skill: SKILLS[0], percent: "50", note: "" });

  const invalidate = (key: string) => qc.invalidateQueries({ queryKey: [key, active] });

  const attachFile = async (kind: "plan" | "sheet", file: File | null) => {
    if (!file) return;
    const problem = courseMaterialError(file);
    if (problem) return toast.error(problem);
    setFileBusy(kind);
    setFilePercent(null);
    try {
      const { path, name } = await uploadCourseMaterial(file, active, (sent, total) => setFilePercent(total ? Math.floor((sent / total) * 100) : 0));
      if (kind === "plan") setPlan((p) => ({ ...p, file_url: path, file_name: name }));
      else setSheet((s) => ({ ...s, file_path: path, file_name: name }));
      toast.success("تم رفع الملف");
    } catch (e: any) {
      toast.error(/size|exceed|large/i.test(e?.message ?? "") ? "حجم الملف أكبر من المسموح" : e?.message || "تعذّر رفع الملف");
    } finally {
      setFileBusy("");
      setFilePercent(null);
    }
  };

  const { data: students } = useQuery({
    queryKey: ["content-students", active],
    enabled: !!active,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data } = await supabase.from("section_students").select("user_id").eq("section_id", active);
      const ids = (data || []).map((r) => r.user_id as string);
      if (!ids.length) return [] as { user_id: string; full_name: string }[];
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
      return (profs || []) as { user_id: string; full_name: string }[];
    },
  });
  const nameOf = (id: string) => students?.find((s) => s.user_id === id)?.full_name || "متدرب";

  const { data: planItems, isLoading } = useQuery({
    queryKey: ["plan-items", active],
    enabled: !!active,
    queryFn: async () => {
      const { data, error } = await supabase.from("study_plan_items").select("*").eq("section_id", active).order("day_date", { nullsFirst: false }).order("sort_order");
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: sheets } = useQuery({
    queryKey: ["worksheets", active],
    queryFn: async () => {
      const { data, error } = await supabase.from("worksheets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: anns } = useQuery({
    queryKey: ["announcements", active],
    enabled: !!active,
    queryFn: async () => {
      const { data, error } = await supabase.from("announcements").select("*").eq("section_id", active).order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: highlights } = useQuery({
    queryKey: ["highlights", active],
    enabled: !!active,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_highlights").select("*").eq("section_id", active).order("week_start", { ascending: false }).limit(12);
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: progress } = useQuery({
    queryKey: ["skill-progress", active],
    enabled: !!active,
    queryFn: async () => {
      const { data, error } = await supabase.from("skill_progress").select("*").eq("section_id", active).order("week_start", { ascending: false }).limit(60);
      if (error) throw error;
      return data as any[];
    },
  });

  const save = useMutation({
    mutationFn: async (kind: string) => {
      if (kind === "plan") {
        const { error } = await supabase.from("study_plan_items").insert({
          section_id: active, trainer_id: userId, title: plan.title.trim(),
          content: plan.content.trim() || null, day_date: plan.day_date || null,
          day_label: plan.day_label.trim() || null, sort_order: (planItems?.length || 0) + 1,
          file_url: plan.file_url.trim() || null, file_name: plan.file_name.trim() || null,
        });
        if (error) throw error;
      } else if (kind === "worksheet") {
        const { error } = await supabase.from("worksheets").insert({
          created_by: userId, section_id: active, title: sheet.title.trim(), level: sheet.level.trim() || null,
          audience: sheet.audience, source: sheet.source.trim() || null, description: sheet.description.trim() || null,
          file_url: sheet.file_path.trim() || sheet.file_url.trim() || null,
          link_url: sheet.link_url.trim() || null, audio_url: sheet.audio_url.trim() || null,
        });
        if (error) throw error;
      } else if (kind === "announcement") {
        const section = sections.find((s) => s.id === active);
        const { error } = await supabase.from("announcements").insert({
          section_id: active, course_id: section?.course_id || null, author_id: userId,
          title: ann.title.trim(), body: ann.body.trim() || null,
        });
        if (error) throw error;
      } else if (kind === "highlight") {
        const { error } = await supabase.from("student_highlights").insert({
          section_id: active, trainer_id: userId, user_id: hl.user_id, reason: hl.reason.trim() || null,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("skill_progress").insert({
          section_id: active, trainer_id: userId, user_id: prog.user_id, skill: prog.skill,
          percent: Math.max(0, Math.min(100, Number(prog.percent) || 0)), note: prog.note.trim() || null,
        });
        if (error) throw error;
      }
    },
    onSuccess: (_d, kind) => {
      const map: Record<string, string> = { plan: "plan-items", worksheet: "worksheets", announcement: "announcements", highlight: "highlights", progress: "skill-progress" };
      invalidate(map[kind as string]);
      toast.success("تم الحفظ");
      setDialog(null);
      setPlan({ day_date: "", day_label: "", title: "", content: "", file_url: "", file_name: "" });
      setSheet({ title: "", level: "", audience: "adults", source: "", description: "", file_url: "", link_url: "", audio_url: "", file_path: "", file_name: "" });
      setAnn({ title: "", body: "" });
      setHl({ user_id: "", reason: "" });
      setProg({ user_id: "", skill: SKILLS[0], percent: "50", note: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async ({ table, id }: { table: string; id: string }) => {
      const { error } = await supabase.from(table as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      ["plan-items", "worksheets", "announcements", "highlights", "skill-progress"].forEach(invalidate);
      toast.success("تم الحذف");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (sections.length === 0) {
    return <p className="text-xs text-muted-foreground text-center py-10">أنشئ شعبة أولًا.</p>;
  }

  const DelBtn = ({ table, id }: { table: string; id: string }) => (
    <button onClick={() => remove.mutate({ table, id })} className="shrink-0 p-1.5 rounded-lg text-destructive hover:bg-destructive/10">
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-sm">المحتوى التعليمي</h2>
        <select value={active} onChange={(e) => setSectionId(e.target.value)} className="input-base text-xs w-auto">
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.name}{s.courses?.title ? ` — ${s.courses.title}` : ""}</option>
          ))}
        </select>
      </div>

      <Card title="ملفات المحتوى (مجلدات)" icon={FolderTree}>
        <ContentLibrary key={active} sectionId={active} editable userId={userId} />
      </Card>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title="الخطة الدراسية" icon={CalendarRange} action={<AddButton onClick={() => setDialog("plan")} label="إضافة يوم" />}>
            {!planItems?.length ? <p className="text-[11px] text-muted-foreground">لم تُضف خطة بعد.</p> : (
              <div className="divide-y divide-border">
                {planItems.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold">{p.day_label || (p.day_date ? new Date(p.day_date).toLocaleDateString("ar") : "يوم")} — {p.title}</p>
                      {p.content && <p className="text-[11px] text-muted-foreground whitespace-pre-wrap">{p.content}</p>}
                      {p.file_url && (
                        <div className="mt-1">
                          <MaterialLink value={p.file_url} name={p.file_name || "فتح الملف"} />
                        </div>
                      )}
                    </div>
                    <DelBtn table="study_plan_items" id={p.id} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="أوراق العمل" icon={FileText} action={<AddButton onClick={() => setDialog("worksheet")} label="إضافة ورقة" />}>
            {!sheets?.length ? <p className="text-[11px] text-muted-foreground">لا توجد أوراق عمل بعد.</p> : (
              <div className="divide-y divide-border">
                {sheets.map((w) => (
                  <div key={w.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{w.title}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {[w.level, w.audience === "kids" ? "أطفال" : "كبار", w.source].filter(Boolean).join(" • ")}
                      </p>
                      <div className="flex gap-3 mt-1">
                        {w.file_url && <MaterialLink value={w.file_url} label="الملف" />}
                        {w.link_url && <a href={w.link_url} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-primary underline">الرابط</a>}
                        {w.audio_url && <SafeAudio src={w.audio_url} className="h-7" />}
                      </div>
                    </div>
                    {w.created_by === userId && <DelBtn table="worksheets" id={w.id} />}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="التنبيهات والإعلانات" icon={Megaphone} action={<AddButton onClick={() => setDialog("announcement")} label="إعلان جديد" />}>
            {!anns?.length ? <p className="text-[11px] text-muted-foreground">لا توجد إعلانات.</p> : (
              <div className="divide-y divide-border">
                {anns.map((a) => (
                  <div key={a.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold">{a.title}</p>
                      {a.body && <p className="text-[11px] text-muted-foreground whitespace-pre-wrap">{a.body}</p>}
                      <p className="text-[10px] text-muted-foreground">{new Date(a.created_at).toLocaleDateString("ar")}</p>
                    </div>
                    <DelBtn table="announcements" id={a.id} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="متدرب الأسبوع" icon={Star} action={<AddButton onClick={() => setDialog("highlight")} label="ترشيح" />}>
            {!highlights?.length ? <p className="text-[11px] text-muted-foreground">لم تُرشّح أسماء بعد.</p> : (
              <div className="divide-y divide-border">
                {highlights.map((h) => (
                  <div key={h.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold">{nameOf(h.user_id)}</p>
                      <p className="text-[10px] text-muted-foreground">{h.reason || "متميز"} • أسبوع {new Date(h.week_start).toLocaleDateString("ar")}</p>
                    </div>
                    <DelBtn table="student_highlights" id={h.id} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="متابعة التقدم في المهارات" icon={TrendingUp} action={<AddButton onClick={() => setDialog("progress")} label="تسجيل نسبة" />}>
            {!progress?.length ? <p className="text-[11px] text-muted-foreground">لا توجد نِسَب مسجلة.</p> : (
              <div className="divide-y divide-border">
                {progress.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold">{nameOf(p.user_id)} — {p.skill}</p>
                      <div className="h-1.5 rounded-full bg-muted mt-1.5 overflow-hidden">
                        <div className="h-full gradient-primary" style={{ width: `${p.percent}%` }} />
                      </div>
                    </div>
                    <span className="text-xs font-bold shrink-0">{p.percent}%</span>
                    <DelBtn table="skill_progress" id={p.id} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle>
              {dialog === "plan" && "إضافة يوم للخطة الدراسية"}
              {dialog === "worksheet" && "إضافة ورقة عمل"}
              {dialog === "announcement" && "إعلان جديد للشعبة"}
              {dialog === "highlight" && "ترشيح متدرب الأسبوع"}
              {dialog === "progress" && "تسجيل نسبة تقدم"}
            </DialogTitle>
          </DialogHeader>

          {dialog === "plan" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="التاريخ"><input type="date" value={plan.day_date} onChange={(e) => setPlan({ ...plan, day_date: e.target.value })} className="input-base" /></Field>
                <Field label="وصف اليوم"><input value={plan.day_label} onChange={(e) => setPlan({ ...plan, day_label: e.target.value })} className="input-base" placeholder="اليوم الأول" /></Field>
              </div>
              <Field label="العنوان"><input value={plan.title} onChange={(e) => setPlan({ ...plan, title: e.target.value })} className="input-base" /></Field>
              <Field label="محتوى الحصة"><textarea rows={4} value={plan.content} onChange={(e) => setPlan({ ...plan, content: e.target.value })} className="input-base" /></Field>
              <FilePicker
                label="إرفاق ملف (PDF، Word، صورة…)"
                attached={plan.file_name}
                busy={fileBusy === "plan"}
                percent={filePercent}
                onPick={(file) => attachFile("plan", file)}
              />
            </div>
          )}

          {dialog === "worksheet" && (
            <div className="space-y-3">
              <Field label="العنوان"><input value={sheet.title} onChange={(e) => setSheet({ ...sheet, title: e.target.value })} className="input-base" /></Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="المستوى"><input value={sheet.level} onChange={(e) => setSheet({ ...sheet, level: e.target.value })} className="input-base" placeholder="Level 1" /></Field>
                <Field label="الفئة">
                  <select value={sheet.audience} onChange={(e) => setSheet({ ...sheet, audience: e.target.value })} className="input-base">
                    <option value="adults">كبار</option>
                    <option value="kids">أطفال</option>
                  </select>
                </Field>
                <Field label="المصدر"><input value={sheet.source} onChange={(e) => setSheet({ ...sheet, source: e.target.value })} className="input-base" placeholder="Headway" /></Field>
              </div>
              <Field label="الوصف"><textarea rows={2} value={sheet.description} onChange={(e) => setSheet({ ...sheet, description: e.target.value })} className="input-base" /></Field>
              <FilePicker
                label="رفع ملف الورقة (PDF، Word…)"
                attached={sheet.file_name}
                busy={fileBusy === "sheet"}
                percent={filePercent}
                onPick={(file) => attachFile("sheet", file)}
              />
              <Field label="أو رابط ملف خارجي"><input value={sheet.file_url} onChange={(e) => setSheet({ ...sheet, file_url: e.target.value })} className="input-base" dir="ltr" /></Field>
              <Field label="رابط الموقع"><input value={sheet.link_url} onChange={(e) => setSheet({ ...sheet, link_url: e.target.value })} className="input-base" dir="ltr" /></Field>
              <Field label="رابط المقطع الصوتي"><input value={sheet.audio_url} onChange={(e) => setSheet({ ...sheet, audio_url: e.target.value })} className="input-base" dir="ltr" /></Field>
            </div>
          )}

          {dialog === "announcement" && (
            <div className="space-y-3">
              <Field label="العنوان"><input value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} className="input-base" /></Field>
              <Field label="نص الإعلان"><textarea rows={4} value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} className="input-base" /></Field>
            </div>
          )}

          {dialog === "highlight" && (
            <div className="space-y-3">
              <Field label="المتدرب">
                <select value={hl.user_id} onChange={(e) => setHl({ ...hl, user_id: e.target.value })} className="input-base">
                  <option value="">اختر المتدرب</option>
                  {(students || []).map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}
                </select>
              </Field>
              <Field label="سبب التميز"><input value={hl.reason} onChange={(e) => setHl({ ...hl, reason: e.target.value })} className="input-base" /></Field>
            </div>
          )}

          {dialog === "progress" && (
            <div className="space-y-3">
              <Field label="المتدرب">
                <select value={prog.user_id} onChange={(e) => setProg({ ...prog, user_id: e.target.value })} className="input-base">
                  <option value="">اختر المتدرب</option>
                  {(students || []).map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="المهارة">
                  <select value={prog.skill} onChange={(e) => setProg({ ...prog, skill: e.target.value })} className="input-base">
                    {SKILLS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="النسبة %"><input type="number" min={0} max={100} value={prog.percent} onChange={(e) => setProg({ ...prog, percent: e.target.value })} className="input-base" /></Field>
              </div>
              <Field label="ملاحظة"><input value={prog.note} onChange={(e) => setProg({ ...prog, note: e.target.value })} className="input-base" /></Field>
            </div>
          )}

          <DialogFooter>
            <button onClick={() => setDialog(null)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => dialog && save.mutate(dialog)}
              disabled={save.isPending || !!fileBusy}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {save.isPending ? "جارٍ الحفظ…" : fileBusy ? "انتظر رفع الملف…" : "حفظ"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default TrainerContent;
