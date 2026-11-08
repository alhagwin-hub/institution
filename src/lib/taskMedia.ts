import { supabase } from "@/integrations/supabase/client";
import { getPrivateMediaUrl } from "./privateMedia";
import { MAX_UPLOAD_BYTES, RESUMABLE_THRESHOLD, resumableUpload } from "./resumableUpload";

export const TASK_MEDIA_BUCKET = "task-media";

export type MediaKind = "image" | "audio" | "video" | "file";

export const mediaKindOf = (mime: string): MediaKind => {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  return "file";
};

export const uploadTaskMedia = async (file: Blob, folder: string, fileName?: string) => {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("يجب تسجيل الدخول لرفع الملف");
  const name = fileName || (file as File).name || "media";
  const ext = name.includes(".") ? name.split(".").pop() : "bin";
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("حجم الملف أكبر من ٥ جيجابايت");
  const prefix = `${uid}/${folder}/`;
  const path = `${prefix}${crypto.randomUUID()}.${ext}`;
  if (file.size > RESUMABLE_THRESHOLD) {
    return resumableUpload({ bucket: TASK_MEDIA_BUCKET, prefix, newPath: path, file, contentType: file.type || undefined }).promise;
  }
  const { error } = await supabase.storage
    .from(TASK_MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return path;
};

export const getTaskMediaUrl = async (path: string) => {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return getPrivateMediaUrl(TASK_MEDIA_BUCKET, path);
};
