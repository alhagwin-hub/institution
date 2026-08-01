import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

const AdminSettings = () => {
  const qc = useQueryClient();
  const [siteName, setSiteName] = useState("");
  const [siteTagline, setSiteTagline] = useState("");
  const [tabbyMerchantCode, setTabbyMerchantCode] = useState("");
  const [tabbyPublicKey, setTabbyPublicKey] = useState("");

  const merchantCodeValid =
    tabbyMerchantCode.trim() === "" || /^[A-Za-z0-9_-]{2,64}$/.test(tabbyMerchantCode.trim());

  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*");
      if (error) throw error;
      const map: Record<string, string> = {};
      (data || []).forEach((r: { key: string; value: string | null }) => {
        map[r.key] = r.value || "";
      });
      return map;
    },
  });

  useEffect(() => {
    if (data) {
      setSiteName(data.site_name || "");
      setSiteTagline(data.site_tagline || "");
      setTabbyMerchantCode(data.tabby_merchant_code || "");
      setTabbyPublicKey(data.tabby_public_key || "");
    }
  }, [data]);

  const saveMut = useMutation({
    mutationFn: async () => {
      if (!merchantCodeValid) {
        throw new Error("كود التاجر يجب أن يكون بأحرف إنجليزية وأرقام فقط (مثل: mystoreSAU)");
      }
      const updates = [
        { key: "site_name", value: siteName },
        { key: "site_tagline", value: siteTagline },
        { key: "tabby_merchant_code", value: tabbyMerchantCode.trim() },
        { key: "tabby_public_key", value: tabbyPublicKey.trim() },
      ];
      for (const u of updates) {
        const { error } = await supabase
          .from("site_settings")
          .upsert(u, { onConflict: "key" });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
      qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("تم حفظ الإعدادات");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading)
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="max-w-xl">
      <h2 className="font-bold text-lg mb-5">إعدادات الموقع</h2>
      <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
            اسم الموقع / المعهد
          </label>
          <input
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="input-base"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
            الشعار / العنوان الفرعي
          </label>
          <input
            value={siteTagline}
            onChange={(e) => setSiteTagline(e.target.value)}
            className="input-base"
          />
        </div>
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending}
          className="inline-flex items-center gap-2 gradient-primary text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          حفظ التغييرات
        </button>
      </div>

      <h2 className="font-bold text-lg mt-8 mb-5">إعدادات تابي (Tabby)</h2>
      <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
            كود التاجر Merchant Code (أحرف إنجليزية وأرقام فقط)
          </label>
          <input
            value={tabbyMerchantCode}
            onChange={(e) => setTabbyMerchantCode(e.target.value)}
            placeholder="mystoreSAU"
            dir="ltr"
            className="input-base text-left"
          />
          {!merchantCodeValid && (
            <p className="text-xs text-destructive mt-1.5">
              القيمة غير صالحة — استخدم الكود كما هو في حساب تابي (أحرف إنجليزية/أرقام فقط).
            </p>
          )}
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
            المفتاح العام Public Key (pk_...)
          </label>
          <input
            value={tabbyPublicKey}
            onChange={(e) => setTabbyPublicKey(e.target.value)}
            placeholder="pk_..."
            dir="ltr"
            className="input-base text-left"
          />
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          هذه القيم عامة وتُستخدم لعرض سنيبت تابي على صفحات الكورسات والاستمارة. أما المفتاح السري
          فيُحفظ في أسرار الخادم ولا يظهر هنا.
        </p>
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending || !merchantCodeValid}
          className="inline-flex items-center gap-2 gradient-primary text-white font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          حفظ إعدادات تابي
        </button>
      </div>
    </div>
  );
};

export default AdminSettings;
