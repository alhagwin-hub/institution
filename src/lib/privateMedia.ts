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

export async function getPrivateMediaUrl(bucket: "task-media" | "lecture-recordings", path: string) {
  if (!path || path.split("/").some(p => !p || p === "." || p === "..")) return null;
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
  await ready;
  return `/private-media/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}