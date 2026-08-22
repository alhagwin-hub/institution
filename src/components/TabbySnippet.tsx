import { useEffect, useId, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";

type Variant = "promo" | "card";

interface TabbySnippetProps {
  /** Raw price text (e.g. "1,500 ريال") or a number */
  price: string | number | null | undefined;
  variant?: Variant;
  /** only for promo */
  source?: "product" | "cart";
  className?: string;
}

const SCRIPTS: Record<Variant, string> = {
  promo: "https://checkout.tabby.ai/tabby-promo.js",
  card: "https://checkout.tabby.ai/tabby-card.js",
};

let configPromise: Promise<{ publicKey: string; merchantCode: string }> | null = null;
const getConfig = () => {
  if (!configPromise) {
    configPromise = supabase.functions
      .invoke("tabby-config")
      .then(({ data }) => ({
        publicKey: (data as any)?.publicKey ?? "",
        merchantCode: (data as any)?.merchantCode ?? "",
      }))
      .catch(() => ({ publicKey: "", merchantCode: "" }));
  }
  return configPromise;
};

const scriptPromises: Partial<Record<Variant, Promise<void>>> = {};
const loadScript = (variant: Variant) => {
  if (!scriptPromises[variant]) {
    scriptPromises[variant] = new Promise<void>((resolve, reject) => {
      const src = SCRIPTS[variant];
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
      if (existing) {
        if ((existing as any).dataset.loaded === "true") return resolve();
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject());
        return;
      }
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => {
        el.dataset.loaded = "true";
        resolve();
      };
      el.onerror = () => reject();
      document.body.appendChild(el);
    });
  }
  return scriptPromises[variant]!;
};

/** Converts Arabic-Indic digits and strips any non numeric characters */
const parsePrice = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const normalized = String(value)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/,/g, "")
    .replace(/[^\d.]/g, "");
  const num = parseFloat(normalized);
  return Number.isFinite(num) && num > 0 ? num : null;
};

const TabbySnippet = ({ price, variant = "promo", source = "product", className }: TabbySnippetProps) => {
  const { lang } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const domId = `tabby-${variant}-${reactId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [ready, setReady] = useState(false);
  const amount = parsePrice(price);

  useEffect(() => {
    let cancelled = false;
    if (!amount || !ref.current) return;

    (async () => {
      const [config] = await Promise.all([getConfig(), loadScript(variant)]);
      if (cancelled || !ref.current) return;
      if (!config.publicKey || !config.merchantCode) return;

      const Ctor = (window as any)[variant === "promo" ? "TabbyPromo" : "TabbyCard"];
      if (typeof Ctor !== "function") return;

      ref.current.innerHTML = "";
      setReady(false);
      try {
        // eslint-disable-next-line new-cap
        new Ctor({
          selector: `#${domId}`,
          currency: "SAR",
          price: amount.toFixed(2),
          lang,
          shouldInheritBg: false,
          publicKey: config.publicKey,
          merchantCode: config.merchantCode,
          ...(variant === "promo" ? { source } : {}),
        });
        setReady(true);
      } catch {
        /* snippet failed to render — stay hidden */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [amount, variant, source, domId, lang]);

  if (!amount) return null;

  return <div id={domId} ref={ref} className={className} style={{ minHeight: ready ? undefined : 0 }} />;
};

export default TabbySnippet;
