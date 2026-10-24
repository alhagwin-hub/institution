import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, CreditCard, RefreshCw, Webhook, Printer, FileText, BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  STATUS_LABEL,
  STATUS_COLOR,
  fmtDate as fmt,
  printPaymentsReport,
  printPaymentReceipt,
  paymentMethod,
  type PaymentRow as Payment,
} from "@/lib/paymentReport";
import { useInstituteInfo } from "@/hooks/useInstituteInfo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { amountCents } from "../../../supabase/functions/_shared/paymentRules";

const STATUSES = [
  "all",
  "paid",
  "captured",
  "authorized",
  "pending",
  "failed",
  "rejected",
  "cancelled",
  "expired",
  "refunded",
] as const;


const AdminPayments = () => {
  const info = useInstituteInfo();
  const [filter, setFilter] = useState<(typeof STATUSES)[number]>("all");
  const [registering, setRegistering] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [receiptAmount, setReceiptAmount] = useState("");

  const confirmManualPayment = useMutation({
    mutationFn: async ({ payment, amount }: { payment: Payment; amount: string }) => {
      const cents = amountCents(amount);
      if (!cents) throw new Error("أدخل المبلغ الفعلي الموجود في الإيصال");
      const { error } = await supabase
        .from("enrollment_forms")
        .update({ payment_status: "paid", paid_amount: (cents / 100).toFixed(2), webhook_received_at: new Date().toISOString() })
        .eq("id", payment.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم اعتماد الإيصال وتحديث الحالة إلى مدفوع");
      setReceipt(null);
      refetch();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const registerWebhook = async () => {
    setRegistering(true);
    try {
      const { data, error } = await supabase.functions.invoke("tabby-register-webhook", {
        body: {},
      });
      if (error || (data as { error?: string })?.error) {
        console.error("register webhook:", error, data);
        toast.error("تعذر تسجيل Webhook تابي");
      } else {
        toast.success("تم تسجيل Webhook تابي بنجاح");
      }
    } catch (e) {
      toast.error("تعذر الاتصال بخدمة تابي");
    } finally {
      setRegistering(false);
    }
  };

  const [reconciling, setReconciling] = useState(false);
  const reconcile = async () => {
    setReconciling(true);
    try {
      const { data, error } = await supabase.functions.invoke("tabby-reconcile", { body: {} });
      if (error || (data as { error?: string })?.error) {
        console.error("tabby reconcile:", error, data);
        toast.error("تعذر تحصيل المدفوعات المعلقة");
      } else {
        const checked = (data as { checked?: number })?.checked ?? 0;
        const failures = (data?.results ?? []).filter((r: { error?: string; tabby_status?: string }) => r.error || r.tabby_status === "AUTHORIZED").length;
        if (failures) toast.warning(`تمت مراجعة ${checked} عملية؛ ${failures} تحتاج متابعة ولم يُؤكد تحصيلها`);
        else toast.success(`تمت مراجعة ${checked} عملية`);
        refetch();
      }
    } catch {
      toast.error("تعذر الاتصال بخدمة تابي");
    } finally {
      setReconciling(false);
    }
  };

  const { data: items, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollment_forms")
        .select(
          "id, full_name_ar, full_name_en, national_id, nationality, phone, email, education_level, course_title, paid_amount, payment_status, payment_provider, paymob_transaction_id, tabby_payment_id, webhook_received_at, created_at"
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Payment[];
    },
    refetchInterval: 10000,
  });

  const filtered = (items || []).filter((p) =>
    filter === "all" ? true : (p.payment_status || "pending") === filter
  );

  if (isLoading)
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-primary" />
          حالة المدفوعات
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              if (!filtered.length) return toast.error("لا توجد سجلات للطباعة");
              const ok = printPaymentsReport(
                filtered,
                filter === "all" ? "كل الحالات" : STATUS_LABEL[filter] || filter,
                info.logo
              );
              if (!ok) toast.error("الرجاء السماح بالنوافذ المنبثقة للطباعة");
            }}
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <FileText className="w-4 h-4" />
            طباعة تقرير PDF
          </button>
          <button
            onClick={registerWebhook}
            disabled={registering}
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors disabled:opacity-50"
          >
            <Webhook className={`w-4 h-4 ${registering ? "animate-spin" : ""}`} />
            تسجيل Webhook تابي
          </button>
          <button
            onClick={reconcile}
            disabled={reconciling}
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${reconciling ? "animate-spin" : ""}`} />
            تحصيل المدفوعات المعلقة
          </button>
          <button

            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border border-border hover:bg-muted transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            تحديث
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${
              filter === s
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border hover:bg-muted"
            }`}
          >
            {s === "all" ? "الكل" : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-10 text-center">
          لا توجد عمليات دفع لعرضها.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm text-right">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="p-3 font-semibold">الطالبة</th>
                <th className="p-3 font-semibold">الدورة</th>
                <th className="p-3 font-semibold">المبلغ</th>
                <th className="p-3 font-semibold">طريقة الدفع</th>
                <th className="p-3 font-semibold">الحالة</th>
                <th className="p-3 font-semibold">آخر تحديث</th>
                <th className="p-3 font-semibold">تاريخ الطلب</th>
                <th className="p-3 font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = p.payment_status || "pending";
                return (
                  <tr key={p.id} className="border-b border-border/60 last:border-0">
                    <td className="p-3 font-semibold text-card-foreground">
                      {p.full_name_ar || "—"}
                    </td>
                    <td className="p-3 text-muted-foreground">{p.course_title || "—"}</td>
                    <td className="p-3 text-muted-foreground">{p.paid_amount || "—"}</td>
                    <td className="p-3 text-muted-foreground whitespace-nowrap">{paymentMethod(p)}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          STATUS_COLOR[st] || "bg-muted text-muted-foreground"
                        }`}
                      >
                        {STATUS_LABEL[st] || st}
                      </span>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                      {fmt(p.webhook_received_at)}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                      {fmt(p.created_at)}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2 flex-wrap min-w-[170px]">
                        {st === "pending" && (
                          <Button
                            onClick={() => { setReceipt(p); setReceiptAmount(""); }}
                            disabled={confirmManualPayment.isPending}
                            title="اعتماد الإيصال وتغيير الحالة إلى مدفوع"
                            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                          >
                            {confirmManualPayment.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BadgeCheck className="w-3.5 h-3.5" />}
                            اعتماد الإيصال
                          </Button>
                        )}
                        <button
                          onClick={() => {
                            if (!printPaymentReceipt(p, info.logo))
                              toast.error("الرجاء السماح بالنوافذ المنبثقة للطباعة");
                          }}
                          title="طباعة تقرير الطالبة"
                          className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-muted transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>

                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Dialog open={!!receipt} onOpenChange={(open) => { if (!open) setReceipt(null); }}>
        <DialogContent dir="rtl">
          <DialogHeader><DialogTitle>اعتماد الإيصال</DialogTitle></DialogHeader>
          <p className="text-sm">{receipt?.full_name_ar} — {receipt?.course_title}</p>
          <label htmlFor="receipt-amount" className="text-sm font-semibold">المبلغ الفعلي في الإيصال (ريال سعودي)</label>
          <Input id="receipt-amount" inputMode="decimal" value={receiptAmount} onChange={e => setReceiptAmount(e.target.value)} />
          <Button disabled={confirmManualPayment.isPending || !amountCents(receiptAmount)} onClick={() => {
            if (receipt) confirmManualPayment.mutate({ payment: receipt, amount: receiptAmount });
          }}>اعتماد المبلغ والإيصال</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPayments;