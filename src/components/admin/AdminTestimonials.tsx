import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Check, X, Trash2, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Testimonial = {
  id: string;
  full_name: string;
  rating: number;
  comment: string;
  status: string;
  created_at: string;
  course_title: string | null;
};

const AdminTestimonials = () => {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Testimonial[];
    },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    qc.invalidateQueries({ queryKey: ["public-testimonials"] });
  };

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("testimonials").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تم التحديث");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteOne = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("testimonials").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("تم الحذف");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = (items || []).filter((t) => filter === "all" || t.status === filter);

  const counts = {
    all: items?.length || 0,
    pending: items?.filter((t) => t.status === "pending").length || 0,
    approved: items?.filter((t) => t.status === "approved").length || 0,
    rejected: items?.filter((t) => t.status === "rejected").length || 0,
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="font-bold text-lg">آراء الطالبات</h2>
        <p className="text-xs text-muted-foreground mt-1">راجعي الآراء قبل نشرها في الصفحة الرئيسية</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {(["pending", "approved", "rejected", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-colors ${
              filter === f
                ? "gradient-primary text-white"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {f === "pending" && "قيد المراجعة"}
            {f === "approved" && "موافق عليها"}
            {f === "rejected" && "مرفوضة"}
            {f === "all" && "الكل"}
            <span className="mr-1.5 opacity-70">({counts[f]})</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
          لا توجد آراء في هذه الفئة
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((t) => (
            <div key={t.id} className="bg-card rounded-2xl border border-border p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-bold text-sm text-card-foreground">{t.full_name}</p>
                  {t.course_title && (
                    <p className="text-[11px] text-primary font-semibold mt-0.5">{t.course_title}</p>
                  )}
                  <div className="flex gap-0.5 mt-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < t.rating ? "fill-accent text-accent" : "text-muted"}`}
                      />
                    ))}
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                    t.status === "approved"
                      ? "bg-green-100 text-green-700"
                      : t.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {t.status === "approved" && "منشور"}
                  {t.status === "pending" && "قيد المراجعة"}
                  {t.status === "rejected" && "مرفوض"}
                </span>
              </div>
              <p className="text-sm text-card-foreground mb-3 leading-relaxed">{t.comment}</p>
              <p className="text-[10px] text-muted-foreground mb-3">
                {new Date(t.created_at).toLocaleDateString("ar")}
              </p>
              <div className="flex gap-2">
                {t.status !== "approved" && (
                  <button
                    onClick={() => updateStatus.mutate({ id: t.id, status: "approved" })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-green-100 text-green-700 hover:bg-green-200 text-xs font-bold py-2 rounded-lg transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> موافقة
                  </button>
                )}
                {t.status !== "rejected" && (
                  <button
                    onClick={() => updateStatus.mutate({ id: t.id, status: "rejected" })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-yellow-100 text-yellow-700 hover:bg-yellow-200 text-xs font-bold py-2 rounded-lg transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> رفض
                  </button>
                )}
                <button
                  onClick={() => deleteOne.mutate(t.id)}
                  className="inline-flex items-center justify-center bg-red-50 text-red-600 hover:bg-red-100 text-xs p-2 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminTestimonials;
