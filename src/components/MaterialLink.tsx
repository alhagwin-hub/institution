import { useEffect, useState } from "react";
import { courseMaterialUrl } from "@/lib/courseMaterials";

/**
 * Opens a course file. Stored files resolve to a protected same-origin address,
 * pasted external links are used as they are.
 */
export const MaterialLink = ({
  value,
  name,
  label = "فتح الملف",
  className = "text-[11px] font-bold text-primary underline",
}: {
  value?: string | null;
  name?: string | null;
  label?: string;
  className?: string;
}) => {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    if (!value) return;
    courseMaterialUrl(value)
      .then((u) => {
        if (!alive) return;
        if (u) setUrl(u);
        else setFailed(true);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [value]);

  if (!value) return null;
  if (failed) return <span className="text-[11px] text-muted-foreground">تعذّر فتح الملف</span>;
  if (!url) return <span className="text-[11px] text-muted-foreground">جارٍ التحضير…</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className={className}>
      {name || label}
    </a>
  );
};
