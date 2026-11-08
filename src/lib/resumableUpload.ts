import * as tus from "tus-js-client";
import { supabase } from "@/integrations/supabase/client";

// Supabase Storage resumable (TUS) uploads require exactly 6MB chunks.
export const RESUMABLE_CHUNK_SIZE = 6 * 1024 * 1024;
// Storage keeps an unfinished resumable upload URL for 24 hours.
const RESUME_WINDOW_MS = 23 * 60 * 60 * 1000;
// A request with no progress for this long is treated as stalled and resumed.
const STALL_MS = 45_000;

type PreviousUpload = { metadata: Record<string, string>; creationTime: string };

/** Pick a previous unfinished upload of the same file that is safe to continue. */
export function pickResumable(
  previous: PreviousUpload[],
  bucket: string,
  prefix: string,
  now = Date.now(),
): PreviousUpload | null {
  return (
    previous
      .filter((p) => {
        const name = p.metadata?.objectName ?? "";
        const age = now - new Date(p.creationTime).getTime();
        return (
          p.metadata?.bucketName === bucket &&
          name.startsWith(prefix) &&
          !name.includes("..") &&
          Number.isFinite(age) && age >= 0 && age < RESUME_WINDOW_MS
        );
      })
      .sort((a, b) => new Date(b.creationTime).getTime() - new Date(a.creationTime).getTime())[0] ?? null
  );
}

export class UploadCancelledError extends Error {
  constructor() { super("upload cancelled"); this.name = "UploadCancelledError"; }
}

/** Files above this size go through the resumable upload instead of one request. */
export const RESUMABLE_THRESHOLD = RESUMABLE_CHUNK_SIZE;
/** Largest file the storage accepts (5GB). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024;

export type ResumableUploadHandle = { promise: Promise<string>; cancel: () => void };

/**
 * Upload a large file in 6MB pieces. Network drops, sleeping phones and
 * stalled requests resume from the last finished piece instead of restarting,
 * and a reload with the same file continues the earlier upload.
 * Resolves with the stored object path.
 */
export function resumableUpload(opts: {
  bucket: string;
  /** Folder prefix the object must live under, e.g. `${userId}/external/`. */
  prefix: string;
  /** Path to use when no earlier upload of this file can be continued. */
  newPath: string;
  file: Blob;
  contentType?: string;
  /** Continue an earlier upload of the same file (only meaningful for picked files with a name). */
  resume?: boolean;
  onProgress?: (sent: number, total: number) => void;
}): ResumableUploadHandle {
  const { bucket, prefix, newPath, file, onProgress } = opts;
  const resume = opts.resume ?? (typeof File !== "undefined" && file instanceof File);
  const contentType = opts.contentType || file.type || "application/octet-stream";
  let upload: tus.Upload | null = null;
  let cancelled = false;
  let watchdog: ReturnType<typeof setInterval> | null = null;
  let lastProgressAt = Date.now();
  let restarting = false;

  let rejectFn: ((e: Error) => void) | null = null;
  const stop = () => { if (watchdog) clearInterval(watchdog); watchdog = null; };

  const promise = new Promise<string>((resolve, reject) => {
    rejectFn = reject;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("not signed in");

      let path = newPath;
      upload = new tus.Upload(file, {
        endpoint: `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/upload/resumable`,
        chunkSize: RESUMABLE_CHUNK_SIZE,
        retryDelays: [0, 2000, 5000, 10000, 15000, 30000, 30000, 60000, 60000, 60000, 60000, 60000],
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        storeFingerprintForResuming: resume,
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "x-upsert": "false",
        },
        metadata: { bucketName: bucket, objectName: path, contentType, cacheControl: "3600" },
        // Long uploads outlive the sign-in token, so every request gets a fresh one.
        onBeforeRequest: async (req) => {
          const { data: s } = await supabase.auth.getSession();
          if (s.session) req.setHeader("authorization", `Bearer ${s.session.access_token}`);
        },
        onProgress: (sent, total) => { lastProgressAt = Date.now(); onProgress?.(sent, total); },
        onSuccess: () => { stop(); resolve(path); },
        onError: (err) => { stop(); reject(err); },
      });

      const previous = resume ? await upload.findPreviousUploads() : [];
      const resumable = pickResumable(previous as PreviousUpload[], bucket, prefix);
      if (resumable) {
        path = resumable.metadata.objectName;
        upload.resumeFromPreviousUpload(resumable as any);
      }
      if (cancelled) return;
      lastProgressAt = Date.now();
      upload.start();

      // Restart stalled requests (e.g. after the phone screen turned off); resumes in place.
      watchdog = setInterval(async () => {
        if (!upload || restarting || cancelled) return;
        if (Date.now() - lastProgressAt < STALL_MS) return;
        restarting = true;
        try { await upload.abort(); } catch { /* ignore */ }
        lastProgressAt = Date.now();
        if (!cancelled) upload.start();
        restarting = false;
      }, 5000);
    })().catch((e) => { stop(); reject(e); });
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      stop();
      // Keep the stored fingerprint so choosing the same file again continues.
      upload?.abort(false).catch(() => {});
      rejectFn?.(new UploadCancelledError());
    },
  };
}
