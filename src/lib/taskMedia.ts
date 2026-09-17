import { supabase } from "@/integrations/supabase/client";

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
  const path = `${uid}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(TASK_MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return path;
};

export const getTaskMediaUrl = async (path: string) => {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const { data, error } = await supabase.storage
    .from(TASK_MEDIA_BUCKET)
    .createSignedUrl(path, 60 * 60 * 6);
  if (error) return null;
  return data?.signedUrl ?? null;
};
