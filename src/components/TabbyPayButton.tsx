import { Loader2 } from "lucide-react";
import tabbyBadge from "@/assets/tabby-badge.svg";

interface TabbyPayButtonProps {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Unified Tabby payment button used across the app.
 * Shows the official Tabby badge with "قسّمها على 4 دفعات · بدون فوائد".
 */
const TabbyPayButton = ({ onClick, loading, disabled, className = "" }: TabbyPayButtonProps) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className={`bg-[#3eedbf] text-[#02333a] rounded-xl font-black text-sm hover:opacity-90 transition-opacity shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-2 px-6 py-3 ${className}`}
  >
    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
    <span>قسّمها على 4 دفعات · بدون فوائد مع</span>
    <img src={tabbyBadge} alt="تابي" className="h-5 w-auto" />
  </button>
);

export default TabbyPayButton;