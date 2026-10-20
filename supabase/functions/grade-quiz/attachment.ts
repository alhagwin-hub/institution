/** Answer paths are untrusted, even when loaded from a saved submission. */
export async function signAnswerImage(db: any, path: unknown, studentId: string): Promise<string | null> {
  if (typeof path !== "string" || !path || path.length > 1024 ||
      path.includes("\\") || path.includes("%") ||
      path.split("/").some(part => !part || part === "." || part === "..")) return null;
  const { data: owned, error } = await db.rpc("quiz_grading_attachment_owned", {
    _path: path, _owner_id: studentId,
  });
  if (error || owned !== true) return null;
  const { data, error: signError } = await db.storage.from("task-media").createSignedUrl(path, 120);
  return signError ? null : data?.signedUrl ?? null;
}