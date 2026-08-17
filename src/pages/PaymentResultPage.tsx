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

const REJECTION_MESSAGES: Record<string, { ar: string; en: string }> = {
  not_available: {
    ar: "نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى.",
    en: "Sorry, Tabby is unable to approve this purchase. Please use an alternative payment method for your order.",
  },
  order_amount_too_high: {
    ar: "قيمة الطلب تفوق الحد الأقصى المسموح به حاليًا مع تابي. يُرجى تخفيض قيمة السلة أو استخدام وسيلة دفع أخرى.",
    en: "This purchase is above your current spending limit with Tabby, try a smaller cart or use another payment method.",
  },
  order_amount_too_low: {
    ar: "قيمة الطلب أقل من الحد الأدنى المطلوب لاستخدام خدمة تابي. يُرجى زيادة قيمة الطلب أو استخدام وسيلة دفع أخرى.",
    en: "The purchase amount is below the minimum amount required to use Tabby, please use another payment method.",
  },
};

const PaymentResultPage = () => {
  const { t, dir } = useLanguage();
  const [params] = useSearchParams();
  const paymentId = params.get("payment_id");
  const redirectStatus = params.get("status");
  const courseId = params.get("course");

  const [verified, setVerified] = useState<Verified | null>(null);
  const [loading, setLoading] = useState(!!paymentId);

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

  const status = verified?.tabby_status;
  const isPaid = status === "AUTHORIZED" || status === "CLOSED";
  const isCancelled = status === "EXPIRED" || (!status && redirectStatus === "cancel");
  const isRejected = status === "REJECTED" || (!status && redirectStatus === "failure");
  const reason = verified?.rejection_reason ?? "not_available";
  const rejection = REJECTION_MESSAGES[reason] ?? REJECTION_MESSAGES.not_available;

  const view = loading
    ? {
        icon: Loader2,
        spin: true,
        tone: "bg-muted border-border text-foreground",
        title: t("pay.verifying.title"),
        titleEn: "Verifying your payment",
        message: t("pay.verifying.msg"),
        messageEn: "Please wait while we confirm your Tabby payment.",
      }
    : isPaid
    ? {
        icon: CheckCircle,
        spin: false,
        tone: "bg-emerald-50 border-emerald-200 text-emerald-800",
        title: t("pay.confirmed.title"),
        titleEn: "Payment confirmed",
        message: t("pay.confirmed.msg"),
        messageEn: "Thank you! Your Tabby payment was confirmed and your enrollment is being processed.",
      }
    : isCancelled
    ? {
        icon: XCircle,
        spin: false,
        tone: "bg-amber-50 border-amber-200 text-amber-800",
        title: t("pay.cancelled.title"),
        titleEn: "Payment cancelled",
        message: t("pay.cancelled.msg"),
        messageEn: "You cancelled the Tabby payment. You can try again anytime.",
      }
    : isRejected || verified
    ? {
        icon: AlertCircle,
        spin: false,
        tone: "bg-red-50 border-red-200 text-red-800",
        title: t("pay.notApproved.title"),
        titleEn: "Payment not approved",
        message: rejection.ar,
        messageEn: rejection.en,
      }
    : {
        icon: AlertCircle,
        spin: false,
        tone: "bg-red-50 border-red-200 text-red-800",
        title: t("pay.incomplete.title"),
        titleEn: "Payment incomplete",
        message: rejection.ar,
        messageEn: rejection.en,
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
            <h1 className="text-2xl font-bold mb-1">{view.title}</h1>
            <p className="text-sm opacity-80 mb-4" dir="ltr">{view.titleEn}</p>
            <p className="text-sm leading-relaxed">{view.message}</p>
            <p className="text-sm leading-relaxed opacity-80 mt-2" dir="ltr">{view.messageEn}</p>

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
