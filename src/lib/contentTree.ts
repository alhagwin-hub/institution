export type ContentFolder = { id: string; parent_id: string | null; name: string; sort_order?: number };
export type ContentFile = { id: string; folder_id: string | null; name: string; sort_order?: number };

export const MAX_FOLDER_NAME = 120;

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "ar", { numeric: true, sensitivity: "base" });

/** Folders directly inside `parentId` (null = top level), sorted by name. */
export const childFolders = <T extends ContentFolder>(folders: T[], parentId: string | null) =>
  folders.filter((f) => (f.parent_id ?? null) === parentId).sort(byName);

/** Files directly inside `folderId` (null = top level), sorted by name. */
export const filesIn = <T extends ContentFile>(files: T[], folderId: string | null) =>
  files.filter((f) => (f.folder_id ?? null) === folderId).sort(byName);

/** Path from the top level down to `folderId`. Stops safely on broken or looping data. */
export const breadcrumb = <T extends ContentFolder>(folders: T[], folderId: string | null): T[] => {
  const map = new Map(folders.map((f) => [f.id, f]));
  const path: T[] = [];
  const seen = new Set<string>();
  let cur = folderId ? map.get(folderId) : undefined;
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    path.unshift(cur);
    cur = cur.parent_id ? map.get(cur.parent_id) : undefined;
  }
  return path;
};

/** The folder itself plus every folder nested under it, at any depth. */
export const descendantFolderIds = (folders: ContentFolder[], folderId: string): string[] => {
  const result: string[] = [];
  const queue = [folderId];
  const seen = new Set<string>();
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    folders.filter((f) => f.parent_id === id).forEach((f) => queue.push(f.id));
  }
  return result;
};

/** How many folders and files sit inside a folder, counting nested ones. */
export const countInside = (folders: ContentFolder[], files: ContentFile[], folderId: string) => {
  const ids = new Set(descendantFolderIds(folders, folderId));
  return {
    folders: ids.size - 1,
    files: files.filter((f) => f.folder_id && ids.has(f.folder_id)).length,
  };
};

/** Checks a new or renamed folder name against its siblings in the same place. */
export const folderNameError = (
  name: string,
  folders: ContentFolder[],
  parentId: string | null,
  editingId?: string,
): string | null => {
  const clean = name.trim();
  if (!clean) return "اكتب اسم المجلد";
  if (clean.length > MAX_FOLDER_NAME) return `اسم المجلد أطول من ${MAX_FOLDER_NAME} حرفًا`;
  const taken = childFolders(folders, parentId).some(
    (f) => f.id !== editingId && f.name.trim().toLocaleLowerCase() === clean.toLocaleLowerCase(),
  );
  return taken ? "يوجد مجلد بنفس الاسم في هذا المكان" : null;
};

export const formatBytes = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return "";
  const units = ["بايت", "ك.ب", "م.ب", "ج.ب"];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
};
