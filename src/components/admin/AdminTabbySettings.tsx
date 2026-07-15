import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Save, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

type TabbyRow = {
  merchant_code: string | null;
  public_key: string | null;
  secret_key: string | null;
  updated_at: string | null;
};

const mask = (v: string | null | undefined) => {
  if (!v) return "—";
  if (v.length <= 6) return "•".repeat(v.length);
  return v.slice(0, 3) + "•".repeat(Math.max(4, v.length - 6)) + v.slice(-3);
};

const AdminTabbySettings = () => {
  const qc = useQueryClient();
  const [merchantCode, setMerchantCode] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [showMerchant, setShowMerchant] = useState(false);
  const [showPublic, setShowPublic] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["tabby-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tabby_settings" as never)
        .select("merchant_code, public_key, secret_key, updated_at")
        .maybeSingle();
      if (error) throw error;
      return (data ?? {}) as TabbyRow;
    },
  });

  useEffect(() => {
    if (data) {
      setMerchantCode(data.merchant_code ?? "");
      setPublicKey(data.public_key ?? "");
      setSecretKey(data.secret_key ?? "");
    }
  }, [data]);

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = { id: true };
      // Only overwrite fields the admin actually changed (non-empty)
      if (merchantCode.trim()) payload.merchant_code = merchantCode.trim();
      if (publicKey.trim()) payload.public_key = publicKey.trim();
      if (secretKey.trim()) payload.secret_key = secretKey.trim();
      const { error } = await supabase
        .from("tabby_settings" as never)
        .upsert(payload as never, { onConflict: "id" });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tabby-settings"] });
      toast.success("تم حفظ إعدادات تابي");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading)
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );

  const Field = ({
    label,
    value,
    setValue,
    show,
    setShow,
    current,
  }: {
    label: string;
    value: string;
    setValue: (v: string) => void;
    show: boolean;
    setShow: (v: boolean) => void;
    current: string | null | undefined;
  }) => (
    <div>
      <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
        {label}
      </label>
      <div className="text-[11px] text-muted-foreground mb-1.5">
        القيمة الحالية:{" "}
        <span className="font-mono">{mask(current)}</span>
      </div>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="اتركه فارغاً للإبقاء على القيمة الحالية"
          className="input-base pr-10"
          autoComplete="off"
          dir="ltr"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute inset-y-0 left-2 flex items-center text-muted-foreground hover:text-foreground"
          aria-label={show ? "إخفاء" : "إظهار"}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-xl">
      <h2 className="font-bold text-lg mb-2">إعدادات تابي (Tabby)</h2>
      <p className="text-xs text-muted-foreground mb-5">
        تُستخدم هذه المفاتيح لبوابة الدفع. تُخزَّن مشفَّرة ولا تظهر إلا للمشرفين.
      </p>
      <div className="bg-card rounded-2xl border border-border p-6 space-y-5">
        <Field
          label="TABBY_MERCHANT_CODE"
          value={merchantCode}
          setValue={setMerchantCode}
          show={showMerchant}
          setShow={setShowMerchant}
          current={data?.merchant_code}
        />
        <Field
          label="TABBY_PUBLIC_KEY"
          value={publicKey}
          setValue={setPublicKey}
          show={showPublic}
          setShow={setShowPublic}
          current={data?.public_key}
        />
        <Field
          label="TABBY_SECRET_KEY"
          value={secretKey}
          setValue={setSecretKey}
          show={showSecret}
          setShow={setShowSecret}
          current={data?.secret_key}
        />
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending}
          className="inline-flex items-center gap-2 gradient-primary text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          حفظ التغييرات
        </button>
        {data?.updated_at && (
          <p className="text-[11px] text-muted-foreground">
            آخر تحديث: {new Date(data.updated_at).toLocaleString("ar-SA")}
          </p>
        )}
      </div>
    </div>
  );
};

export default AdminTabbySettings;