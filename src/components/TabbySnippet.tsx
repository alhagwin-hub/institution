import { useEffect, useId, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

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

let configPromise: Promise<{ publicKey: string; merchantCode: string; error?: string | null }> | null = null;
const getConfig = () => {
  if (!configPromise) {
    configPromise = supabase.functions
      .invoke("tabby-config")
      .then(({ data }) => ({
        publicKey: (data as any)?.publicKey ?? "",
        merchantCode: (data as any)?.merchantCode ?? "",
        error: (data as any)?.error ?? null,
      }))
      .catch((e) => {
        console.warn("[Tabby] failed to load config", e);
        return { publicKey: "", merchantCode: "", error: "config_unavailable" };
      });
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
  const ref = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const domId = `tabby-${variant}-${reactId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [ready, setReady] = useState(false);
  const amount = parsePrice(price);

  useEffect(() => {
    let cancelled = false;
    if (!amount || !ref.current) return;

    (async () => {
      const [config] = await Promise.all([
        getConfig(),
        loadScript(variant).catch(() => {
          console.warn(`[Tabby] failed to load ${variant} script`);
        }),
      ]);
      if (cancelled || !ref.current) return;
      if (!config.publicKey || !config.merchantCode) {
        console.warn(
          `[Tabby] snippet hidden — credentials unavailable (${config.error ?? "missing keys"}). ` +
            "حدّث مفاتيح تابي من لوحة التحكم > الإعدادات.",
        );
        return;
      }

      const Ctor = (window as any)[variant === "promo" ? "TabbyPromo" : "TabbyCard"];
      if (typeof Ctor !== "function") {
        console.warn(`[Tabby] ${variant} script did not expose its constructor`);
        return;
      }

      ref.current.innerHTML = "";
      try {
        // eslint-disable-next-line new-cap
        new Ctor({
          selector: `#${domId}`,
          currency: "SAR",
          price: amount.toFixed(2),
          lang: "ar",
          shouldInheritBg: false,
          publicKey: config.publicKey,
          merchantCode: config.merchantCode,
          ...(variant === "promo" ? { source } : {}),
        });
        setReady(true);
      } catch (e) {
        console.warn(`[Tabby] ${variant} snippet failed to render`, e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [amount, variant, source, domId]);

  if (!amount) return null;

  return <div id={domId} ref={ref} className={className} style={{ minHeight: ready ? undefined : 0 }} />;
};

export default TabbySnippet;
