// Lecture recordings can be an external link (YouTube, Google Drive, OneDrive...)
// instead of an uploaded file, so trainers' laptops never have to process huge videos.

/** Returns a clean https URL, or null when the text is not a safe web link. */
export const normalizeRecordingLink = (raw: string): string | null => {
  let text = (raw ?? "").trim();
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol === "http:") url.protocol = "https:";
  if (url.protocol !== "https:") return null;
  if (!url.hostname.includes(".") || url.username || url.password) return null;
  const out = url.toString();
  return out.length <= 2000 ? out : null;
};
