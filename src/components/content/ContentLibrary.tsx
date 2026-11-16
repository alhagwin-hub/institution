import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft, File as FileIcon, FileAudio, FileImage, FileText, FileVideo, Folder, FolderOpen,
  FolderPlus, Home, Link2, Loader2, Pencil, Trash2, Upload,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MaterialLink } from "@/components/MaterialLink";
import {
  COURSE_MATERIAL_ACCEPT, COURSE_MATERIAL_BUCKET, courseMaterialError, courseMaterialExtension, uploadCourseMaterial,
} from "@/lib/courseMaterials";
import { breadcrumb, childFolders, countInside, descendantFolderIds, filesIn, folderNameError, formatBytes } from "@/lib/contentTree";

type FolderRow = { id: string; section_id: string; parent_id: string | null; name: string; created_by: string; sort_order: number };
type FileRow = {
  id: string; section_id: string; folder_id: string | null; name: string; created_by: string;
  file_path: string | null; link_url: string | null; size_bytes: number | null; sort_order: number;
};

const iconFor = (f: FileRow) => {
  if (f.link_url) return Link2;
  const ext = courseMaterialExtension(f.name);
  if (["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) return FileImage;
  if (["mp3", "m4a", "wav"].includes(ext)) return FileAudio;
  if (["mp4", "mov", "webm"].includes(ext)) return FileVideo;
  if (["pdf", "doc", "docx", "txt", "ppt", "pptx", "xls", "xlsx", "csv"].includes(ext)) return FileText;
  return FileIcon;
};

type Props = { sectionId: string; editable?: boolean; userId?: string };

const ContentLibrary = ({ sectionId, editable = false, userId }: Props) => {
  const qc = useQueryClient();
  const [current, setCurrent] = useState<string | null>(null);
  const [folderDialog, setFolderDialog] = useState<null | { mode: "new" } | { mode: "rename"; folder: FolderRow }>(null);
  const [folderName, setFolderName] = useState("");
  const [linkDialog, setLinkDialog] = useState(false);
  const [link, setLink] = useState({ name: "", url: "" });
  const [toDelete, setToDelete] = useState<null | { kind: "folder"; row: FolderRow } | { kind: "file"; row: FileRow }>(null);
  const [busy, setBusy] = useState(false);
  const [upload, setUpload] = useState<null | { index: number; total: number; percent: number; name: string }>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const key = ["content-library", sectionId];
  const { data, isLoading } = useQuery({
    queryKey: key,
    enabled: !!sectionId,
    refetchInterval: editable ? false : 30000,
    queryFn: async () => {
      const [fo, fi] = await Promise.all([
        supabase.from("content_folders").select("*").eq("section_id", sectionId),
        supabase.from("content_files").select("*").eq("section_id", sectionId),
      ]);
      if (fo.error) throw fo.error;
      if (fi.error) throw fi.error;
      return { folders: (fo.data || []) as FolderRow[], files: (fi.data || []) as FileRow[] };
    },
  });
  const folders = data?.folders ?? [];
  const files = data?.files ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: key });

  // If the open folder was deleted, go back to the top level.
  const currentId = current && folders.some((f) => f.id === current) ? current : null;
  const path = useMemo(() => breadcrumb(folders, currentId), [folders, currentId]);
  const subFolders = childFolders(folders, currentId);
  const here = filesIn(files, currentId);

  const openFolderDialog = (d: NonNullable<typeof folderDialog>) => {
    setFolderName(d.mode === "rename" ? d.folder.name : "");
    setFolderDialog(d);
  };

  const saveFolder = async () => {
    if (!folderDialog) return;
    const parent = folderDialog.mode === "rename" ? folderDialog.folder.parent_id : currentId;
    const problem = folderNameError(folderName, folders, parent, folderDialog.mode === "rename" ? folderDialog.folder.id : undefined);
    if (problem) return toast.error(problem);
    setBusy(true);
    const { error } = folderDialog.mode === "rename"
      ? await supabase.from("content_folders").update({ name: folderName.trim() }).eq("id", folderDialog.folder.id)
      : await supabase.from("content_folders").insert({ section_id: sectionId, parent_id: currentId, name: folderName.trim(), created_by: userId });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(folderDialog.mode === "rename" ? "تم تغيير الاسم" : "تم إنشاء المجلد");
    setFolderDialog(null);
    refresh();
  };

  const uploadFiles = async (list: File[]) => {
    if (!list.length || upload) return;
    const ok: File[] = [];
    for (const f of list) {
      const problem = courseMaterialError(f);
      if (problem) toast.error(`${f.name}: ${problem}`);
      else ok.push(f);
    }
    if (!ok.length) return;
    const target = currentId;
    let done = 0;
    for (let i = 0; i < ok.length; i++) {
      const file = ok[i];
      setUpload({ index: i + 1, total: ok.length, percent: 0, name: file.name });
      try {
        const { path: stored, name } = await uploadCourseMaterial(file, sectionId, (sent, total) =>
          setUpload((u) => (u ? { ...u, percent: total ? Math.floor((sent / total) * 100) : 0 } : u)),
        );
        const { error } = await supabase.from("content_files").insert({
          section_id: sectionId, folder_id: target, name, file_path: stored, size_bytes: file.size, created_by: userId,
        });
        if (error) throw error;
        done++;
      } catch (e: any) {
        toast.error(`${file.name}: ${/size|exceed|large/i.test(e?.message ?? "") ? "حجم الملف أكبر من المسموح" : e?.message || "تعذّر الرفع"}`);
      }
    }
    setUpload(null);
    refresh();
    if (done) toast.success(done === 1 ? "تم رفع الملف" : `تم رفع ${done} ملفات`);
  };

  const saveLink = async () => {
    const name = link.name.trim();
    const url = link.url.trim();
    if (!name) return toast.error("اكتب اسم الرابط");
    if (!/^https:\/\/\S+$/i.test(url)) return toast.error("الرابط لازم يبدأ بـ https://");
    setBusy(true);
    const { error } = await supabase.from("content_files").insert({
      section_id: sectionId, folder_id: currentId, name, link_url: url, created_by: userId,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("تمت إضافة الرابط");
    setLinkDialog(false);
    setLink({ name: "", url: "" });
    refresh();
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(true);
    let paths: string[] = [];
    let error;
    if (toDelete.kind === "folder") {
      const ids = new Set(descendantFolderIds(folders, toDelete.row.id));
      paths = files.filter((f) => f.folder_id && ids.has(f.folder_id) && f.file_path && f.created_by === userId).map((f) => f.file_path!);
      ({ error } = await supabase.from("content_folders").delete().eq("id", toDelete.row.id));
    } else {
      if (toDelete.row.file_path && toDelete.row.created_by === userId) paths = [toDelete.row.file_path];
      ({ error } = await supabase.from("content_files").delete().eq("id", toDelete.row.id));
    }
    if (!error && paths.length) await supabase.storage.from(COURSE_MATERIAL_BUCKET).remove(paths);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("تم الحذف");
    setToDelete(null);
    refresh();
  };

  const deleteInfo = toDelete?.kind === "folder" ? countInside(folders, files, toDelete.row.id) : null;

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  if (!editable && !folders.length && !files.length) return <p className="text-xs text-muted-foreground">لا توجد ملفات بعد.</p>;

  return (
    <div className="space-y-3">
      {/* Path */}
      <nav className="flex flex-wrap items-center gap-1 text-xs">
        <button onClick={() => setCurrent(null)} className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-muted ${!currentId ? "font-bold text-primary" : "text-muted-foreground"}`}>
          <Home className="w-3.5 h-3.5" /> الملفات الرئيسية
        </button>
        {path.map((f, i) => (
          <span key={f.id} className="inline-flex items-center gap-1">
            <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
            <button
              onClick={() => setCurrent(f.id)}
              className={`px-2 py-1 rounded-lg hover:bg-muted ${i === path.length - 1 ? "font-bold text-primary" : "text-muted-foreground"}`}
            >
              {f.name}
            </button>
          </span>
        ))}
      </nav>

      {editable && (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => openFolderDialog({ mode: "new" })} className="inline-flex items-center gap-1.5 border border-border text-[11px] font-bold px-3 py-2 rounded-xl hover:bg-muted">
            <FolderPlus className="w-3.5 h-3.5 text-primary" /> مجلد جديد
          </button>
          <button
            onClick={() => inputRef.current?.click()}
            disabled={!!upload}
            className="inline-flex items-center gap-1.5 gradient-primary text-primary-foreground text-[11px] font-bold px-3 py-2 rounded-xl disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" /> رفع ملفات
          </button>
          <button onClick={() => setLinkDialog(true)} className="inline-flex items-center gap-1.5 border border-border text-[11px] font-bold px-3 py-2 rounded-xl hover:bg-muted">
            <Link2 className="w-3.5 h-3.5 text-primary" /> إضافة رابط
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={COURSE_MATERIAL_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const list = Array.from(e.target.files || []);
              e.target.value = "";
              uploadFiles(list);
            }}
          />
        </div>
      )}

      {upload && (
        <div className="rounded-xl bg-muted/60 p-3 space-y-1.5">
          <p className="text-[11px] font-semibold">
            جارٍ رفع {upload.total > 1 ? `${upload.index} من ${upload.total}` : "الملف"}: {upload.name} — {upload.percent}% … لا تغلق الصفحة
          </p>
          <div className="h-1.5 rounded-full bg-background overflow-hidden">
            <div className="h-full gradient-primary transition-all" style={{ width: `${upload.percent}%` }} />
          </div>
        </div>
      )}

      <div
        onDragOver={editable ? (e) => { e.preventDefault(); setDragging(true); } : undefined}
        onDragLeave={editable ? () => setDragging(false) : undefined}
        onDrop={editable ? (e) => { e.preventDefault(); setDragging(false); uploadFiles(Array.from(e.dataTransfer.files || [])); } : undefined}
        className={`rounded-xl border ${dragging ? "border-primary border-dashed bg-primary/5" : "border-border"} divide-y divide-border`}
      >
        {currentId && (
          <button
            onClick={() => setCurrent(path.length > 1 ? path[path.length - 2].id : null)}
            className="w-full text-start px-3 py-2 text-[11px] text-muted-foreground hover:bg-muted/50"
          >
            ← رجوع
          </button>
        )}

        {subFolders.map((f) => {
          const c = countInside(folders, files, f.id);
          return (
            <div key={f.id} className="flex items-center gap-2 px-3 py-2.5 hover:bg-muted/40">
              <button onClick={() => setCurrent(f.id)} className="flex-1 min-w-0 flex items-center gap-2.5 text-start">
                <Folder className="w-5 h-5 text-accent shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-bold truncate">{f.name}</span>
                  <span className="block text-[10px] text-muted-foreground">
                    {[c.folders ? `${c.folders} مجلد` : "", `${c.files} ملف`].filter(Boolean).join(" • ")}
                  </span>
                </span>
              </button>
              {editable && (
                <>
                  <button onClick={() => openFolderDialog({ mode: "rename", folder: f })} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted" aria-label="تغيير اسم المجلد">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setToDelete({ kind: "folder", row: f })} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10" aria-label="حذف المجلد">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          );
        })}

        {here.map((f) => {
          const Icon = iconFor(f);
          return (
            <div key={f.id} className="flex items-center gap-2.5 px-3 py-2.5">
              <Icon className="w-5 h-5 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                {f.link_url ? (
                  <a href={f.link_url} target="_blank" rel="noreferrer" className="block text-xs font-bold text-primary underline truncate">{f.name}</a>
                ) : (
                  <MaterialLink value={f.file_path} name={f.name} className="block text-xs font-bold text-primary underline truncate" />
                )}
                {f.size_bytes ? <span className="text-[10px] text-muted-foreground">{formatBytes(f.size_bytes)}</span> : null}
              </div>
              {editable && (
                <button onClick={() => setToDelete({ kind: "file", row: f })} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10" aria-label="حذف الملف">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}

        {!subFolders.length && !here.length && (
          <div className="px-3 py-8 text-center text-[11px] text-muted-foreground">
            <FolderOpen className="w-6 h-6 mx-auto mb-2 opacity-60" />
            {editable ? "المجلد فاضي. أنشئ مجلدًا أو ارفع ملفات، أو اسحب الملفات وأفلتها هنا." : "هذا المجلد فاضي."}
          </div>
        )}
      </div>

      <Dialog open={!!folderDialog} onOpenChange={(v) => !v && setFolderDialog(null)}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle>{folderDialog?.mode === "rename" ? "تغيير اسم المجلد" : "مجلد جديد"}</DialogTitle>
          </DialogHeader>
          {folderDialog?.mode === "new" && (
            <p className="text-[11px] text-muted-foreground">
              بيُنشأ داخل: {path.length ? path.map((p) => p.name).join(" / ") : "الملفات الرئيسية"}
            </p>
          )}
          <input
            autoFocus
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveFolder()}
            className="input-base"
            placeholder="مثال: الوحدة الأولى"
            maxLength={120}
          />
          <DialogFooter>
            <button onClick={() => setFolderDialog(null)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button onClick={saveFolder} disabled={busy} className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-bold disabled:opacity-50">
              {busy ? "جارٍ الحفظ…" : "حفظ"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={linkDialog} onOpenChange={setLinkDialog}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader><DialogTitle>إضافة رابط</DialogTitle></DialogHeader>
          <input value={link.name} onChange={(e) => setLink({ ...link, name: e.target.value })} className="input-base" placeholder="اسم الرابط" />
          <input value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} className="input-base" placeholder="https://" dir="ltr" />
          <DialogFooter>
            <button onClick={() => setLinkDialog(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button onClick={saveLink} disabled={busy} className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-bold disabled:opacity-50">حفظ</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف «{toDelete?.row.name}»؟</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteInfo && (deleteInfo.folders || deleteInfo.files)
                ? `بينحذف معه كل اللي بداخله: ${deleteInfo.folders} مجلد و${deleteInfo.files} ملف. ما يمكن التراجع.`
                : "ما يمكن التراجع عن الحذف."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmDelete(); }} disabled={busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {busy ? "جارٍ الحذف…" : "حذف"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ContentLibrary;
