import { supabase } from "@/integrations/supabase/client";

let ready: Promise<void> | undefined;
export function installPrivateMediaAuth() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.addEventListener("message", async event => {
    if (event.data?.type !== "private-media-auth" || !event.ports[0]) return;
    const { data } = await supabase.auth.getSession();
    event.ports[0].postMessage(data.session ? {
      token: data.session.access_token,
      base: import.meta.env.VITE_SUPABASE_URL,
      key: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    } : null);
  });
}

export type PrivateBucket = "task-media" | "lecture-recordings";
const validPath = (path: string) => !!path && !path.split("/").some(p => !p || p === "." || p === "..");

export function privateMediaEndpoint(base: string, bucket: PrivateBucket, path: string) {
  return `${base}/functions/v1/private-media?bucket=${bucket}&path=${encodeURIComponent(path)}`;
}

/**
 * Download a protected file straight from the page with the current session.
 * Does not depend on the background helper, which some browsers (hard reload,
 * restricted Safari modes) never let take control, leaving players spinning.
 */
export async function fetchPrivateMediaBlob(bucket: PrivateBucket, path: string, timeoutMs = 60000) {
  if (!validPath(path)) throw new Error("invalid path");
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("signed out");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(privateMediaEndpoint(import.meta.env.VITE_SUPABASE_URL, bucket, path), {
      headers: { Authorization: `Bearer ${data.session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    return await res.blob();
  } finally {
    clearTimeout(timer);
  }
}

export async function getPrivateMediaUrl(bucket: PrivateBucket, path: string) {
  if (!validPath(path)) return null;
  if (!("serviceWorker" in navigator)) throw new Error("هذا المتصفح لا يدعم تشغيل الملفات المحمية؛ استخدم متصفحًا محدثًا");
  ready ??= (async () => {
    if (!navigator.serviceWorker.controller) {
      await navigator.serviceWorker.register("/private-media-worker.js", { scope: "/" });
      await Promise.race([
        new Promise<void>(resolve => {
          if (navigator.serviceWorker.controller) return resolve();
          navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true });
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("تعذّر تهيئة تشغيل الملفات المحمية")), 10000)),
      ]);
    }
  })();
  // A failed setup must not block every later attempt until the page reloads.
  await ready.catch((e) => { ready = undefined; throw e; });
  return `/private-media/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}