import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Phone, Trash2, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Interest = {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  status: string;
  notes: string | null;
  created_at: string;
  course_id: string;
  courses: { title: string; image_url: string | null } | null;
};

const USER_TYPE_LABEL: Record<string, string> = {
  visitor_male: "زائر",
  visitor_female: "زائرة",
  student_male: "طالب",
  student_female: "طالبة",
};

const userTypeLabel = (gender: string | null, type: string | null) => {
  if (!type) return null;
  const key = `${type}_${gender || "male"}`;
  return USER_TYPE_LABEL[key] || (type === "student" ? "طالب/ـة" : "زائر/ـة");
};

const STATUSES = ["new", "contacted", "enrolled", "cancelled"] as const;
const STATUS_LABEL: Record<string, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  enrolled: "مسجل",
  cancelled: "ملغي",
};
const STATUS_COLOR: Record<string, string> = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-yellow-100 text-yellow-700",
  enrolled: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const AdminCourseInterests = () => {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | typeof STATUSES[number]>("all");

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-course-interests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_interests")
        .select("*, courses(title, image_url)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Interest[];
    },
  });

  const userIds = Array.from(new Set((items || []).map((i) => i.user_id))).filter(Boolean);
  const { data: profiles } = useQuery({
    queryKey: ["admin-interest-profiles", userIds.join(",")],
    queryFn: async () => {
      if (userIds.length === 0) return [];
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, gender, user_type")
        .in("user_id", userIds);
      if (error) throw error;
      return data;
    },
    enabled: userIds.length > 0,
  });
  const profileByUser = new Map((profiles || []).map((p: any) => [p.user_id, p]));

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("course_interests").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-course-interests"] });
      toast.success("تم التحديث");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteOne = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_interests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-course-interests"] });
      toast.success("تم الحذف");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = (items || []).filter((i) => filter === "all" || i.status === filter);
  const counts = {
    all: items?.length || 0,
    ...Object.fromEntries(STATUSES.map((s) => [s, items?.filter((i) => i.status === s).length || 0])),
  } as Record<string, number>;

  return (
    <div>
      <div className="mb-4">
        <h2 className="font-bold text-lg">طلبات التسجيل بالدورات</h2>
        <p className="text-xs text-muted-foreground mt-1">
          الطالبات اللواتي سجلن اهتمامهن بدورات للتواصل معهن
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        <button
          onClick={() => setFilter("all")}
          className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-colors ${
            filter === "all" ? "gradient-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
          }`}
        >
          الكل <span className="mr-1.5 opacity-70">({counts.all})</span>
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-colors ${
              filter === s ? "gradient-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {STATUS_LABEL[s]} <span className="mr-1.5 opacity-70">({counts[s]})</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
          لا توجد طلبات في هذه الفئة
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((it) => {
            const prof = profileByUser.get(it.user_id);
            const typeLbl = userTypeLabel(prof?.gender ?? null, prof?.user_type ?? null);
            return (
            <div key={it.id} className="bg-card rounded-2xl border border-border p-4">
              <div className="flex items-start gap-3 mb-3">
                {it.courses?.image_url && (
                  <img
                    src={it.courses.image_url}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-card-foreground line-clamp-1">
                    {it.courses?.title || "دورة محذوفة"}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <p className="text-xs text-muted-foreground">{it.full_name}</p>
                    {typeLbl && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-primary/10 text-primary">
                        {typeLbl}
                      </span>
                    )}
                  </div>
                  <a
                    href={`tel:${it.phone}`}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
                    dir="ltr"
                  >
                    <Phone className="w-3 h-3" /> {it.phone}
                  </a>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${STATUS_COLOR[it.status]}`}>
                  {STATUS_LABEL[it.status]}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground mb-3 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(it.created_at).toLocaleString("ar")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <select
                  value={it.status}
                  onChange={(e) => updateStatus.mutate({ id: it.id, status: e.target.value })}
                  className="text-xs px-2 py-1.5 rounded-lg border border-border bg-background flex-1 min-w-[120px]"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                  ))}
                </select>
                <a
                  href={`https://wa.me/${it.phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`مرحباً ${it.full_name}، بخصوص اهتمامك بدورة ${it.courses?.title || ""}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-3 py-1.5 rounded-lg bg-[#25D366] text-white font-semibold hover:opacity-90"
                >
                  واتساب
                </a>
                <button
                  onClick={() => deleteOne.mutate(it.id)}
                  className="inline-flex items-center justify-center bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminCourseInterests;
