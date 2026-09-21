import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle, XCircle, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { useLanguage } from "@/contexts/LanguageContext";

type Verified = {
  tabby_status: string;
  payment_status: string;
  rejection_reason: string | null;
  amount: string | null;
};

const PaymentResultPage = () => {
  const { t, dir } = useLanguage();
  const [params] = useSearchParams();
  const paymentId = params.get("payment_id");
  const redirectStatus = params.get("status");
  const courseId = params.get("course");
  const paymobHmac = params.get("hmac");
  const paymobOrder = params.get("order");
  const paymobTransaction = params.get("id");
  const isPaymob = !!(paymobHmac || paymobOrder || paymobTransaction);

  const [verified, setVerified] = useState<Verified | null>(null);
  const [paymobStatus, setPaymobStatus] = useState<"paid" | "pending" | "failed" | null>(null);
  const paymobSuccessHint = redirectStatus === "true" || params.get("success") === "true";
  const [loading, setLoading] = useState(!!paymentId || isPaymob);

  useEffect(() => {
    if (!paymentId) return;
    let active = true;
    setLoading(true);
    supabase.functions
      .invoke("tabby-verify", { body: { payment_id: paymentId } })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) setVerified(data as Verified);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [paymentId]);

  useEffect(() => {
    if (!isPaymob || !!paymentId) return;
    let active = true;
    setLoading(true);

    const checkStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !courseId) {
        setLoading(false);
        return;
      }
      const { data: enrollments, error } = await supabase
        .from("enrollment_forms")
        .select("payment_status")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .order("created_at", { ascending: false })
        .limit(1);
      if (!active || error) return;
      const status = enrollments?.[0]?.payment_status;
      if (status === "paid") {
        setPaymobStatus("paid");
        setLoading(false);
      } else if (status === "failed") {
        setPaymobStatus("failed");
        setLoading(false);
      }
    };

    checkStatus();
    const interval = setInterval(() => {
      checkStatus();
      if (!active) clearInterval(interval);
    }, 3000);

    const timeout = setTimeout(() => {
      active = false;
      clearInterval(interval);
      setLoading(false);
      if (!paymobStatus) setPaymobStatus("pending");
    }, 30000);

    return () => {
      active = false;
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [isPaymob, paymentId, courseId, paymobStatus]);

  const status = verified?.tabby_status;
  const isPaid = status === "AUTHORIZED" || status === "CLOSED" || paymobStatus === "paid";
  const isCancelled = status === "EXPIRED" || (!status && redirectStatus === "cancel") || paymobStatus === "failed";
  const reason = verified?.rejection_reason ?? "not_available";
  const rejectionMessage =
    reason === "order_amount_too_high"
      ? t("pay.reason.amountTooHigh")
      : reason === "order_amount_too_low"
      ? t("pay.reason.amountTooLow")
      : t("pay.reason.notAvailable");

  const view = loading
    ? {
        icon: Loader2,
        spin: true,
        tone: "bg-muted border-border text-foreground",
        title: t("pay.verifying.title"),
        message: t("pay.verifying.msg"),
      }
    : isPaid
    ? {
        icon: CheckCircle,
        spin: false,
        tone: "bg-emerald-50 border-emerald-200 text-emerald-800",
        title: t("pay.confirmed.title"),
        message: t("pay.confirmed.msg"),
      }
    : isCancelled
    ? {
        icon: XCircle,
        spin: false,
        tone: "bg-amber-50 border-amber-200 text-amber-800",
        title: t("pay.cancelled.title"),
        message: t("pay.cancelled.msg"),
      }
    : {
        icon: AlertCircle,
        spin: false,
        tone: "bg-red-50 border-amber-200 text-amber-800",
        title: t("pay.notApproved.title"),
        message: isPaymob && !paymobStatus
          ? t("pay.verifying.msg")
          : rejectionMessage,
      };

  const Icon = view.icon;

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col" dir={dir}>
        <TopBar />
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-16 flex items-center justify-center">
          <div className={`w-full max-w-xl rounded-3xl border p-8 text-center ${view.tone}`}>
            <Icon className={`w-14 h-14 mx-auto mb-4 ${view.spin ? "animate-spin" : ""}`} />
            <h1 className="text-2xl font-bold mb-3">{view.title}</h1>
            <p className="text-sm leading-relaxed">{view.message}</p>

            {isPaid && verified?.amount && (
              <p className="mt-4 text-sm font-semibold">{t("pay.amountPaid")} {verified.amount} {t("pay.riyal")}</p>
            )}

            <div className="mt-8 flex flex-wrap gap-3 justify-center">

              {courseId && (
                <Link
                  to={`/courses/${courseId}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-primary-foreground text-sm font-semibold"
                >
                  {t("pay.backToCourse")} <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link
                to="/student/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-current px-5 py-2.5 text-sm font-semibold"
              >
                {t("pay.myAccount")}
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
};

export default PaymentResultPage;
