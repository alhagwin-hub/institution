import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarRange, FileText, FolderTree, Megaphone, Star, TrendingUp } from "lucide-react";
import ContentLibrary from "@/components/content/ContentLibrary";
import { supabase } from "@/integrations/supabase/client";
import { MaterialLink } from "@/components/MaterialLink";
import { SafeAudio } from "@/components/common/TaskMedia";

const Block = ({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) => (
  <div className="card-modern p-5 space-y-3">
    <h3 className="font-bold text-sm inline-flex items-center gap-2"><Icon className="w-4 h-4 text-primary" /> {title}</h3>
    {children}
  </div>
);

const StudentContent = ({ userId }: { userId: string }) => {
  const { data } = useQuery({
    queryKey: ["student-content", userId],
    refetchInterval: 20000,
    enabled: !!userId,
    queryFn: async () => {
      const [{ data: plan }, { data: sheets }, { data: anns }, { data: highlights }, { data: progress }] = await Promise.all([
        supabase.from("study_plan_items").select("*").order("day_date", { nullsFirst: false }).order("sort_order"),
        supabase.from("worksheets").select("*").order("created_at", { ascending: false }),
        supabase.from("announcements").select("*").order("created_at", { ascending: false }),
        supabase.from("student_highlights").select("*").order("week_start", { ascending: false }).limit(6),
        supabase.from("skill_progress").select("*").eq("user_id", userId).order("week_start", { ascending: false }),
      ]);
      const ids = [...new Set((highlights || []).map((h: any) => h.user_id))];
      let names = new Map<string, string>();
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
        names = new Map((profs || []).map((p: any) => [p.user_id, p.full_name]));
      }
      const [{ data: fo }, { data: fi }] = await Promise.all([
        supabase.from("content_folders").select("section_id"),
        supabase.from("content_files").select("section_id"),
      ]);
      const libraryIds = [...new Set([...(fo || []), ...(fi || [])].map((r: any) => r.section_id as string))];
      let librarySections: { id: string; name: string }[] = [];
      if (libraryIds.length) {
        const { data: secs } = await supabase.from("course_sections").select("id, name").in("id", libraryIds);
        librarySections = libraryIds.map((id) => ({ id, name: (secs || []).find((s: any) => s.id === id)?.name || "الشعبة" }));
      }
      return {
        librarySections,
        plan: plan || [],
        sheets: sheets || [],
        anns: anns || [],
        highlights: (highlights || []).map((h: any) => ({ ...h, name: names.get(h.user_id) || "متدرب" })),
        progress: progress || [],
      };
    },
  });

  const [librarySection, setLibrarySection] = useState("");

  if (!data) return null;
  const { plan, sheets, anns, highlights, progress, librarySections } = data;
  if (!plan.length && !sheets.length && !anns.length && !highlights.length && !progress.length && !librarySections.length) return null;
  const activeLibrary = librarySections.find((s) => s.id === librarySection)?.id || librarySections[0]?.id || "";

  return (
    <div className="mb-8 space-y-4">
      {anns.length > 0 && (
        <Block title="التنبيهات والإعلانات" icon={Megaphone}>
          <div className="divide-y divide-border">
            {anns.map((a: any) => (
              <div key={a.id} className="py-2.5">
                <p className="text-sm font-bold">{a.title}</p>
                {a.body && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{a.body}</p>}
                <p className="text-[10px] text-muted-foreground mt-1">{new Date(a.created_at).toLocaleDateString("ar")}</p>
              </div>
            ))}
          </div>
        </Block>
      )}

      {highlights.length > 0 && (
        <Block title="متدربو الأسبوع" icon={Star}>
          <div className="flex flex-wrap gap-2">
            {highlights.map((h: any) => (
              <span key={h.id} className="text-xs font-bold px-3 py-1.5 rounded-full bg-accent/10 text-accent">
                {h.name}{h.reason ? ` — ${h.reason}` : ""}
              </span>
            ))}
          </div>
        </Block>
      )}

      {librarySections.length > 0 && (
        <Block title="ملفات المحتوى" icon={FolderTree}>
          {librarySections.length > 1 && (
            <select value={activeLibrary} onChange={(e) => setLibrarySection(e.target.value)} className="input-base text-xs w-auto">
              {librarySections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <ContentLibrary key={activeLibrary} sectionId={activeLibrary} />
        </Block>
      )}

      {plan.length > 0 && (
        <Block title="الخطة الدراسية" icon={CalendarRange}>
          <div className="divide-y divide-border">
            {plan.map((p: any) => (
              <div key={p.id} className="py-2.5">
                <p className="text-sm font-bold">
                  {p.day_label || (p.day_date ? new Date(p.day_date).toLocaleDateString("ar") : "يوم")} — {p.title}
                </p>
                {p.content && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{p.content}</p>}
                {p.file_url && (
                  <div className="mt-1.5">
                    <MaterialLink value={p.file_url} name={p.file_name || "فتح الملف"} className="text-xs font-bold text-primary underline" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Block>
      )}

      {sheets.length > 0 && (
        <Block title="أوراق العمل" icon={FileText}>
          <div className="divide-y divide-border">
            {sheets.map((w: any) => (
              <div key={w.id} className="py-2.5">
                <p className="text-sm font-bold">{w.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {[w.level, w.audience === "kids" ? "أطفال" : "كبار", w.source].filter(Boolean).join(" • ")}
                </p>
                {w.description && <p className="text-xs text-muted-foreground">{w.description}</p>}
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  {w.file_url && <MaterialLink value={w.file_url} label="تحميل الملف" className="text-xs font-bold text-primary underline" />}
                  {w.link_url && <a href={w.link_url} target="_blank" rel="noreferrer" className="text-xs font-bold text-primary underline">فتح الرابط</a>}
                  {w.audio_url && <SafeAudio src={w.audio_url} className="h-8" />}
                </div>
              </div>
            ))}
          </div>
        </Block>
      )}

      {progress.length > 0 && (
        <Block title="تقدمي في المهارات" icon={TrendingUp}>
          <div className="space-y-2.5">
            {progress.map((p: any) => (
              <div key={p.id}>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{p.skill}</span><span>{p.percent}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted mt-1 overflow-hidden">
                  <div className="h-full gradient-primary" style={{ width: `${p.percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Block>
      )}
    </div>
  );
};

export default StudentContent;
