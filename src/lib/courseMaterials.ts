import { supabase } from "@/integrations/supabase/client";
import { getPrivateMediaUrl } from "./privateMedia";
import { MAX_UPLOAD_BYTES, RESUMABLE_THRESHOLD, resumableUpload } from "./resumableUpload";

export const COURSE_MATERIAL_BUCKET = "task-media";
export const COURSE_MATERIAL_FOLDER = "course-materials";
export const MAX_COURSE_MATERIAL_BYTES = MAX_UPLOAD_BYTES;

const ALLOWED_EXTENSIONS = [
  "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "zip",
  "jpg", "jpeg", "png", "webp", "gif", "mp3", "m4a", "wav", "mp4", "mov", "webm",
];

export const COURSE_MATERIAL_ACCEPT = ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",");

export const courseMaterialExtension = (name: string) =>
  (name.includes(".") ? (name.split(".").pop() ?? "") : "").toLowerCase();

export const courseMaterialError = (file: File): string | null => {
  const ext = courseMaterialExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return "نوع الملف غير مدعوم. المسموح: PDF، Word، Excel، PowerPoint، صور، صوت أو فيديو.";
  }
  if (file.size === 0) return "الملف فارغ، اختر ملفًا آخر.";
  if (file.size > MAX_COURSE_MATERIAL_BYTES) return "حجم الملف أكبر من ٥ جيجابايت.";
  return null;
};

/** Uploads a study-plan or worksheet file under the signed-in trainer's own folder. */
export async function uploadCourseMaterial(file: File, sectionId: string, onProgress?: (sent: number, total: number) => void) {
  const problem = courseMaterialError(file);
  if (problem) throw new Error(problem);
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("يجب تسجيل الدخول لرفع الملف");
  if (!sectionId) throw new Error("اختر الشعبة أولًا");
  const ext = courseMaterialExtension(file.name) || "bin";
  const prefix = `${uid}/${COURSE_MATERIAL_FOLDER}/${sectionId}/`;
  const newPath = `${prefix}${crypto.randomUUID()}.${ext}`;
  if (file.size > RESUMABLE_THRESHOLD) {
    const path = await resumableUpload({ bucket: COURSE_MATERIAL_BUCKET, prefix, newPath, file, contentType: file.type || undefined, onProgress }).promise;
    return { path, name: file.name };
  }
  const path = newPath;
  const { error } = await supabase.storage
    .from(COURSE_MATERIAL_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return { path, name: file.name };
}

export const isStoredCourseMaterial = (value?: string | null) =>
  !!value && !/^https?:\/\//i.test(value);

/** Turns a stored path (or a pasted external link) into something the browser can open. */
export async function courseMaterialUrl(value?: string | null) {
  if (!value) return null;
  if (!isStoredCourseMaterial(value)) return value;
  return getPrivateMediaUrl(COURSE_MATERIAL_BUCKET, value);
}
