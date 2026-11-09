import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CalendarDays, Clock, MapPin, Users, Layers, CheckCircle2, Radio, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { withLectureConfig, getLectureName } from "@/lib/jitsi";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { toast } from "sonner";

type SectionRow = {
  section_id: string;
  course_sections: {
    id: string;
    name: string;
    trainer_id: string | null;
    start_date: string | null;
    end_date: string | null;
    notes: string | null;
    is_live: boolean;
    meet_url: string | null;
    courses: { title: string; image_url: string | null } | null;
  } | null;
};

type Session = {
  id: string;
  title: string;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
};

const copy = {
  ar: {
    title: "شُعبي وجدولي الدراسي",
    empty: "لم يتم إضافتك إلى أي شعبة بعد. بعد اكتمال التسجيل ستضيفك الإدارة إلى شعبتك ويظهر جدولك هنا.",
    noSessions: "لا توجد جلسات في جدول هذه الشعبة بعد",
    upcoming: "قادمة",
    nextLecture: "المحاضرة القادمة",
    done: "انتهت",
    attendance: "حضوري",
    present: "حاضر", late: "متأخر", absent: "غائب", excused: "معذور",
    joinLive: "انضم الآن",
    liveNow: "مباشر الآن",
    trainer: "المدرب",
  },
  en: {
    title: "My sections & schedule",
    empty: "You have not been added to a section yet. Once enrollment is complete, your schedule will appear here.",
    noSessions: "No sessions scheduled for this section yet",
    upcoming: "Upcoming",
    nextLecture: "Next lecture",
    done: "Done",
    attendance: "My attendance",
    present: "Present", late: "Late", absent: "Absent", excused: "Excused",
    joinLive: "Join now",
    liveNow: "Live now",
    trainer: "Trainer",
  },
} as const;

const StudentSections = ({ userId }: { userId: string }) => {
  const { lang } = useLanguage();
  const c = copy[(lang === "en" ? "en" : "ar") as "ar" | "en"];
  const [active, setActive] = useState<string | null>(null);

  const { data: rows, refetch: refetchSections } = useQuery({
    queryKey: ["student-sections", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("section_students")
        .select("section_id, course_sections(id,name,trainer_id,start_date,end_date,notes,is_live,meet_url,courses(title,image_url))")
        .eq("user_id", userId);
      if (error) throw error;
      return data as unknown as SectionRow[];
    },
    refetchInterval: 15000,
  });

  const sections = (rows || []).map((r) => r.course_sections).filter(Boolean) as NonNullable<SectionRow["course_sections"]>[];
  const liveSections = sections.filter((s) => s.is_live && s.meet_url);
  const currentId = active || liveSections[0]?.id || sections[0]?.id || null;
  const [joining, setJoining] = useState<string | null>(null);

  const joinLive = async (sectionId: string) => {
    if (joining) return;
    setJoining(sectionId);
    try {
      const { data, error } = await (supabase as any).rpc("join_meet", { _section_id: sectionId });
      if (error || !data) { alert(lang === "en" ? "Could not open the lecture" : "تعذر فتح المحاضرة، حاول مرة أخرى"); return; }
      window.location.href = withLectureConfig(data as string, "student", await getLectureName(supabase));
    } finally {
      setTimeout(() => setJoining(null), 1500);
    }
  };
  const current = sections.find((s) => s.id === currentId) || null;

  // Join from the upcoming-lecture row: re-check live state so a lecture the
  // trainer just started opens immediately without waiting for the next poll.
  const joinUpcoming = async (sectionId: string) => {
    if (joining) return;
    const { data: fresh } = await refetchSections();
    const sec = (fresh || []).map((r) => r.course_sections).find((s) => s?.id === sectionId);
    if (sec?.is_live && sec.meet_url) return joinLive(sectionId);
    toast.info(
      lang === "en"
        ? "The lecture hasn't started yet. Press the button again once the trainer starts it."
        : "المحاضرة لم تبدأ بعد، اضغطي الزر مرة ثانية أول ما تبدأ المدربة المحاضرة.",
    );
  };

  const trainerIds = [...new Set(sections.map((s) => s.trainer_id).filter(Boolean))] as string[];
  const { data: trainers } = useQuery({
    queryKey: ["student-section-trainers", trainerIds.join(",")],
    enabled: trainerIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", trainerIds);
      if (error) throw error;
      return data as { user_id: string; full_name: string }[];
    },
  });
  const trainerName = (id: string | null) => trainers?.find((t) => t.user_id === id)?.full_name || null;

  const { data: sessions } = useQuery({
    queryKey: ["student-section-sessions", currentId],
    enabled: !!currentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sessions")
        .select("id,title,session_date,start_time,end_time,location")
        .eq("section_id", currentId!)
        .order("session_date")
        .order("sort_order");
      if (error) throw error;
      return data as Session[];
    },
  });

  const { data: attendance } = useQuery({
    queryKey: ["student-attendance", userId, currentId],
    enabled: !!currentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("session_attendance")
        .select("session_id, status")
        .eq("user_id", userId);
      if (error) throw error;
      return data as { session_id: string; status: string }[];
    },
  });

  const todayStart = new Date(new Date().toDateString());
  const nextSessionId = (sessions || []).find((s) => new Date(s.session_date) >= todayStart)?.id || null;

  const attMap = new Map((attendance || []).map((a) => [a.session_id, a.status]));
  const statusCls: Record<string, string> = {
    present: "bg-green-100 text-green-700",
    late: "bg-yellow-100 text-yellow-700",
    absent: "bg-red-100 text-red-700",
    excused: "bg-blue-100 text-blue-700",
  };
  const statusLabel: Record<string, string> = {
    present: c.present, late: c.late, absent: c.absent, excused: c.excused,
  };

  return (
    <div className="mb-8">
      <h2 className="text-lg font-bold text-foreground mb-3 inline-flex items-center gap-2">
        <Layers className="w-5 h-5 text-primary" /> {c.title}
      </h2>

      {sections.length === 0 ? (
        <div className="card-modern p-6 text-center text-sm text-muted-foreground">{c.empty}</div>
      ) : (
        <div className="space-y-4">
          {liveSections.map((s) => (
            <button
              key={`live-${s.id}`}
              type="button"
              onClick={() => joinLive(s.id)}
              disabled={joining === s.id}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-destructive text-destructive-foreground shadow-lg hover:opacity-95 active:scale-[0.99] transition-all text-start disabled:opacity-80"
            >
              <span className="w-11 h-11 rounded-full bg-destructive-foreground/20 flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5 animate-pulse" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[11px] opacity-85 truncate">{s.courses?.title} — {s.name}</span>
                <span className="block text-base font-black">
                  {lang === "en" ? "Lecture is live now" : "المحاضرة قائمة الآن"}
                </span>
              </span>
              <span className="shrink-0 bg-destructive-foreground text-destructive text-xs font-black px-4 py-2 rounded-full">
                {joining === s.id ? (lang === "en" ? "Opening…" : "جاري الفتح…") : c.joinLive}
              </span>
            </button>
          ))}

          <div className="flex gap-2 overflow-x-auto pb-1">
            {sections.map((s) => {
              const isActive = s.id === currentId;
              return (
                <button
                  key={s.id}
                  onClick={() => setActive(s.id)}
                  className={`shrink-0 px-4 py-3 rounded-2xl border text-start transition-all ${
                    isActive ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card hover:border-primary/50"
                  }`}
                >
                  <span className="block text-[10px] text-muted-foreground">{s.courses?.title}</span>
                  <span className="block text-sm font-black text-card-foreground">{s.name}</span>
                  {s.is_live && s.meet_url && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-destructive">
                      <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" /> {c.liveNow}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {current && (
            <div className="card-modern overflow-hidden">
              <div className="gradient-hero text-white p-5">
                <p className="text-[11px] text-white/70">{current.courses?.title}</p>
                <h3 className="font-black text-lg">{current.name}</h3>
                {trainerName(current.trainer_id) && (
                  <p className="mt-1 inline-flex items-center gap-1.5 bg-white/15 text-white text-[11px] font-bold px-3 py-1 rounded-full">
                    <GraduationCap className="w-3.5 h-3.5" /> {c.trainer}: {trainerName(current.trainer_id)}
                  </p>
                )}
                {current.is_live && current.meet_url && (
                  <button
                    onClick={() => joinLive(current.id)}
                    className="mt-3 inline-flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-full transition-colors"
                  >
                    <Radio className="w-4 h-4 animate-pulse" /> {lang === "en" ? "Lecture is live — " : "المحاضرة قائمة الآن — "}{c.joinLive}
                  </button>
                )}
                <div className="flex flex-wrap gap-4 mt-2 text-[11px] text-white/80">
                  {current.start_date && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {new Date(current.start_date).toLocaleDateString(lang === "en" ? "en-GB" : "ar")}
                      {current.end_date ? ` - ${new Date(current.end_date).toLocaleDateString(lang === "en" ? "en-GB" : "ar")}` : ""}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {sessions?.length || 0}
                  </span>
                </div>
              </div>

              {!sessions || sessions.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">{c.noSessions}</p>
              ) : (
                <div className="divide-y divide-border">
                  {sessions.map((s, i) => {
                    const past = new Date(s.session_date) < new Date(new Date().toDateString());
                    const att = attMap.get(s.id);
                    const isNext = s.id === nextSessionId;
                    const liveNow = isNext && current.is_live && !!current.meet_url;
                    return (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className={`p-4 flex items-start gap-3 ${isNext ? "bg-primary/5" : ""}`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${past ? "bg-muted text-muted-foreground" : "gradient-primary text-white"}`}>
                          {past ? <CheckCircle2 className="w-5 h-5" /> : <CalendarDays className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-card-foreground">{s.title}</p>
                          <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="w-3.5 h-3.5" />
                              {new Date(s.session_date).toLocaleDateString(lang === "en" ? "en-GB" : "ar")}
                            </span>
                            {(s.start_time || s.end_time) && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {s.start_time?.slice(0, 5)}{s.end_time ? ` - ${s.end_time.slice(0, 5)}` : ""}
                              </span>
                            )}
                            {s.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" /> {s.location}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 flex flex-col items-end gap-1">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${past ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                            {past ? c.done : isNext ? c.nextLecture : c.upcoming}
                          </span>
                          {isNext && (
                            <button
                              type="button"
                              onClick={() => joinUpcoming(current.id)}
                              disabled={joining === current.id}
                              className={`mt-1 inline-flex items-center gap-1.5 text-xs font-black px-4 py-2 rounded-full shadow-sm transition-all active:scale-95 disabled:opacity-80 ${
                                liveNow
                                  ? "bg-destructive text-destructive-foreground"
                                  : "bg-primary text-primary-foreground hover:opacity-90"
                              }`}
                            >
                              <Radio className={`w-3.5 h-3.5 ${liveNow ? "animate-pulse" : ""}`} />
                              {joining === current.id ? (lang === "en" ? "Opening…" : "جاري الفتح…") : c.joinLive}
                            </button>
                          )}
                          {att && (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusCls[att] || "bg-muted"}`}>
                              {statusLabel[att] || att}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentSections;
