import tabbyBadge from "@/assets/tabby-badge.svg";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface TabbyPayButtonProps {
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

const TabbyPayButton = ({ onClick, loading, disabled, className }: TabbyPayButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-label="Pay later with Tabby - ادفع لاحقًا عبر تابي"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white text-slate-900 px-5 py-3 text-sm font-bold hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm",
        className
      )}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <>
          <span>ادفع لاحقًا عبر تابي</span>
          <img src={tabbyBadge} alt="Tabby" className="h-6 w-auto" />
          <span className="sr-only">Tabby</span>
        </>
      )}
    </button>
  );
};

export default TabbyPayButton;