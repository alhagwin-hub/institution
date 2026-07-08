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
    aria-label="ادفع لاحقًا مع تابي — قسّمها على 4 دفعات"
    className={`inline-flex items-center justify-center rounded-xl hover:opacity-90 transition-opacity disabled:opacity-60 ${className}`}
  >
    {loading ? (
      <Loader2 className="w-6 h-6 animate-spin text-[#02333a]" />
    ) : (
      <img src={tabbyBadge} alt="تابي" className="h-12 w-auto" />
    )}
  </button>
);

export default TabbyPayButton;