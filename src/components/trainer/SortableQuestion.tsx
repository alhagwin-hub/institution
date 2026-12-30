import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";

export function SortableQuestion({ id, index, count, onMove, children }: {
  id: string; index: number; count: number;
  onMove: (from: number, to: number) => void; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, position: "relative", zIndex: isDragging ? 10 : undefined }}
      data-testid="question-card"
      className={`border rounded-2xl p-4 space-y-3 bg-card ${isDragging ? "border-primary shadow-lg" : "border-border"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-muted-foreground">السؤال {index + 1}</span>
        <div className="flex items-center gap-1">
          <button type="button" aria-label={`نقل السؤال ${index + 1} لأعلى`} disabled={index === 0}
            onClick={() => onMove(index, index - 1)} className="p-2 rounded-lg hover:bg-muted disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
          <button type="button" aria-label={`نقل السؤال ${index + 1} لأسفل`} disabled={index === count - 1}
            onClick={() => onMove(index, index + 1)} className="p-2 rounded-lg hover:bg-muted disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
          <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
            aria-label={`سحب السؤال ${index + 1} لتغيير ترتيبه`} style={{ touchAction: "none" }}
            className="p-2 rounded-lg hover:bg-muted cursor-grab active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-primary">
            <GripVertical className="w-5 h-5" />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}