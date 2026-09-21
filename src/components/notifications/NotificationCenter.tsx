import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Inbox, Loader2, Megaphone, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Role = "admin" | "trainer" | "student";
type SectionLite = { id: string; name: string };
type Person = { user_id: string; full_name: string; role?: string };
type Delivery = {
  id: string;
  read_at: string | null;
  notification_id: string;
  notifications: {
    id: string;
    sender_id: string;
    sender_role: string;
    kind: string;
    title: string;
    body: string;
    created_at: string;
  } | null;
};

const KIND_LABELS: Record<string, string> = {
  general: "عام",
  announcement: "إعلان",
  issue: "مشكلة",
  academic: "أكاديمي",
  payment: "دفع",
  technical: "تقني",
  other: "أخرى",
};

const NotificationCenter = ({ role, userId, sections = [] }: { role: Role; userId: string; sections?: SectionLite[] }) => {
  const qc = useQueryClient();
  const [audience, setAudience] = useState(role === "admin" ? "all" : role === "trainer" ? "section" : "trainer");
  const [recipientId, setRecipientId] = useState("");
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const [kind, setKind] = useState(role === "student" ? "issue" : "general");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const { data: inbox, isLoading } = useQuery({
    queryKey: ["notification-inbox", userId],
    refetchInterval: 60000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notification_recipients")
        .select("id,read_at,notification_id,notifications(id,sender_id,sender_role,kind,title,body,created_at)")
        .eq("recipient_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []) as unknown as Delivery[];
    },
  });

  const senderIds = useMemo(() => [...new Set((inbox || []).map((row) => row.notifications?.sender_id).filter(Boolean))] as string[], [inbox]);
  const { data: senderProfiles } = useQuery({
    queryKey: ["notification-senders", senderIds.join(",")],
    enabled: senderIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("user_id,full_name").in("user_id", senderIds);
      if (error) throw error;
      return data as Person[];
    },
  });

  const { data: recipients } = useQuery({
    queryKey: ["notification-recipient-options", role, userId, sections.map((s) => s.id).join(",")],
    queryFn: async () => {
      if (role === "admin") {
        const [{ data: profiles, error }, { data: roles }] = await Promise.all([
          supabase.from("profiles").select("user_id,full_name").order("full_name"),
          supabase.from("user_roles").select("user_id,role"),
        ]);
        if (error) throw error;
        const roleMap = new Map((roles || []).map((row) => [row.user_id, row.role]));
        return (profiles || []).filter((p) => p.user_id !== userId).map((p) => ({ ...p, role: roleMap.get(p.user_id) || "student" })) as Person[];
      }

      if (role === "trainer") {
        const sectionIds = sections.map((s) => s.id);
        if (!sectionIds.length) return [] as Person[];
        const { data: links, error } = await supabase.from("section_students").select("user_id").in("section_id", sectionIds);
        if (error) throw error;
        const ids = [...new Set((links || []).map((row) => row.user_id))];
        if (!ids.length) return [] as Person[];
        const { data, error: profileError } = await supabase.from("profiles").select("user_id,full_name").in("user_id", ids).order("full_name");
        if (profileError) throw profileError;
        return data as Person[];
      }

      const { data: memberships, error } = await supabase.from("section_students").select("section_id").eq("user_id", userId);
      if (error) throw error;
      const ids = (memberships || []).map((row) => row.section_id);
      if (!ids.length) return [] as Person[];
      const { data: sectionRows, error: sectionError } = await supabase.from("course_sections").select("trainer_id").in("id", ids);
      if (sectionError) throw sectionError;
      const trainerIds = [...new Set((sectionRows || []).map((row) => row.trainer_id).filter(Boolean))] as string[];
      if (!trainerIds.length) return [] as Person[];
      const { data, error: profileError } = await supabase.from("profiles").select("user_id,full_name").in("user_id", trainerIds).order("full_name");
      if (profileError) throw profileError;
      return data as Person[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`notification-inbox-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notification_recipients", filter: `recipient_id=eq.${userId}` }, () => {
        qc.invalidateQueries({ queryKey: ["notification-inbox", userId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc, userId]);

  const send = useMutation({
    mutationFn: async () => {
      const cleanTitle = title.trim();
      const cleanBody = body.trim();
      if (!cleanTitle || cleanTitle.length > 120 || !cleanBody || cleanBody.length > 2000) throw new Error("تحقق من العنوان والتفاصيل");

      if (role === "admin") {
        const { data, error } = await supabase.rpc("send_admin_notification", {
          _audience: audience,
          _recipient_id: recipientId || userId,
          _title: cleanTitle,
          _body: cleanBody,
          _kind: kind,
        });
        if (error) throw error;
        return Number(data);
      }
      if (role === "trainer" && audience === "section") {
        if (!sectionId) throw new Error("اختر الشعبة");
        const { data, error } = await supabase.rpc("send_section_notification", { _section_id: sectionId, _title: cleanTitle, _body: cleanBody, _kind: kind });
        if (error) throw error;
        return Number(data);
      }
      if (!recipientId) throw new Error(role === "student" ? "اختر المدرب" : "اختر الطالب");
      const { error } = await supabase.rpc("send_notification", {
        _recipient_id: recipientId,
        _title: cleanTitle,
        _body: cleanBody,
        _kind: kind,
        _section_id: null,
      });
      if (error) throw error;
      return 1;
    },
    onSuccess: (count) => {
      toast.success(`تم إرسال الإشعار إلى ${count} ${count === 1 ? "مستلم" : "مستلمين"}`);
      setTitle("");
      setBody("");
    },
    onError: (error: Error) => toast.error(error.message || "تعذر إرسال الإشعار"),
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notification_recipients").update({ read_at: new Date().toISOString() }).eq("id", id).eq("recipient_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notification-inbox", userId] }),
  });

  const unread = (inbox || []).filter((row) => !row.read_at).length;
  const senderName = (id: string, senderRole: string) => senderProfiles?.find((p) => p.user_id === id)?.full_name || (senderRole === "admin" ? "إدارة المعهد" : senderRole === "trainer" ? "المدرب" : "الطالب");

  return (
    <section className="space-y-5" dir="rtl">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-5">
        <div className="bg-card border border-border rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-primary" />
            <h2 className="font-bold">{role === "student" ? "إرسال مشكلة للمدرب" : "إرسال إشعار"}</h2>
          </div>

          {role === "admin" && (
            <label className="space-y-1.5 block text-xs font-semibold">المستلمون
              <select className="input-base" value={audience} onChange={(event) => setAudience(event.target.value)}>
                <option value="all">جميع المستخدمين</option><option value="trainers">جميع المدربين</option>
                <option value="students">جميع الطلاب</option><option value="individual">شخص محدد</option>
              </select>
            </label>
          )}
          {role === "trainer" && (
            <label className="space-y-1.5 block text-xs font-semibold">طريقة الإرسال
              <select className="input-base" value={audience} onChange={(event) => setAudience(event.target.value)}>
                <option value="section">شعبة كاملة</option><option value="individual">طالب محدد</option>
              </select>
            </label>
          )}
          {role === "trainer" && audience === "section" && (
            <label className="space-y-1.5 block text-xs font-semibold">الشعبة
              <select className="input-base" value={sectionId} onChange={(event) => setSectionId(event.target.value)}>
                <option value="">اختر الشعبة</option>{sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
              </select>
            </label>
          )}
          {((role === "admin" && audience === "individual") || (role === "trainer" && audience === "individual") || role === "student") && (
            <label className="space-y-1.5 block text-xs font-semibold">{role === "student" ? "المدرب" : role === "trainer" ? "الطالب" : "المستخدم"}
              <select className="input-base" value={recipientId} onChange={(event) => setRecipientId(event.target.value)}>
                <option value="">اختر</option>{(recipients || []).map((person) => <option key={person.user_id} value={person.user_id}>{person.full_name}{role === "admin" ? ` — ${person.role === "trainer" ? "مدرب" : "طالب"}` : ""}</option>)}
              </select>
            </label>
          )}
          <label className="space-y-1.5 block text-xs font-semibold">نوع الإشعار
            <select className="input-base" value={kind} onChange={(event) => setKind(event.target.value)}>
              {(role === "student" ? ["issue", "technical", "academic", "payment", "other"] : ["general", "announcement", "academic", "payment", "technical", "other"]).map((value) => <option key={value} value={value}>{KIND_LABELS[value]}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 block text-xs font-semibold">العنوان
            <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder={role === "student" ? "مثال: مشكلة في فتح الاختبار" : "عنوان واضح ومختصر"} />
          </label>
          <label className="space-y-1.5 block text-xs font-semibold">التفاصيل
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={2000} rows={5} placeholder="اكتب التفاصيل هنا…" />
            <span className="block text-left text-[10px] text-muted-foreground">{body.length}/2000</span>
          </label>
          <Button className="w-full" onClick={() => send.mutate()} disabled={send.isPending || !title.trim() || !body.trim()}>
            {send.isPending ? <Loader2 className="animate-spin" /> : <Send />} إرسال
          </Button>
        </div>

        <div className="bg-card border border-border rounded-lg p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2"><Inbox className="w-5 h-5 text-primary" /><h2 className="font-bold">صندوق الوارد</h2></div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary">{unread} غير مقروء</span>
          </div>
          {isLoading ? <div className="py-12 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div> : !(inbox || []).length ? (
            <div className="py-12 text-center text-muted-foreground"><Bell className="w-9 h-9 mx-auto mb-2 opacity-50" /><p className="text-sm">لا توجد إشعارات حتى الآن</p></div>
          ) : (
            <div className="space-y-2 max-h-[620px] overflow-y-auto pl-1">
              {(inbox || []).map((row) => {
                const note = row.notifications;
                if (!note) return null;
                return (
                  <article key={row.id} className={`border rounded-lg p-4 ${row.read_at ? "border-border bg-background" : "border-primary/40 bg-primary/5"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-sm">{note.title}</h3>
                          <span className="text-[10px] bg-muted text-muted-foreground rounded-full px-2 py-0.5">{KIND_LABELS[note.kind] || note.kind}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">من: {senderName(note.sender_id, note.sender_role)} • {new Date(note.created_at).toLocaleString("ar-SA")}</p>
                      </div>
                      {!row.read_at && <Button variant="ghost" size="icon" title="تعليم كمقروء" onClick={() => markRead.mutate(row.id)}><CheckCheck /></Button>}
                    </div>
                    <p className="text-sm whitespace-pre-wrap mt-3 leading-7">{note.body}</p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default NotificationCenter;