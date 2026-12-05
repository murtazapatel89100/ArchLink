import { Globe } from "@/components/icons";
import type { CountryStat } from "@/lib/mock-data";

const FLAG_CLASS = "h-3.5 w-5 rounded-[2px] shrink-0 border border-white/10";

export function FlagIcon({ code }: { code: CountryStat["code"] }) {
  switch (code) {
    case "XX":
      return (
        <span className="inline-flex h-3.5 w-5 items-center justify-center rounded-[2px] border border-app-border bg-app-surface-secondary text-text-secondary shrink-0">
          <Globe size={10} strokeWidth={1.75} />
        </span>
      );
    case "IN":
      return (
        <svg viewBox="0 0 20 14" className={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="4.67" fill="#FF9933" />
          <rect y="4.67" width="20" height="4.67" fill="#FFFFFF" />
          <rect y="9.33" width="20" height="4.67" fill="#138808" />
          <circle
            cx="10"
            cy="7"
            r="1.6"
            fill="none"
            stroke="#000080"
            strokeWidth="0.7"
          />
        </svg>
      );
    case "US":
      return (
        <svg viewBox="0 0 20 14" className={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="14" fill="#B22234" />
          <rect y="2" width="20" height="2" fill="#FFFFFF" />
          <rect y="6" width="20" height="2" fill="#FFFFFF" />
          <rect y="10" width="20" height="2" fill="#FFFFFF" />
          <rect width="9" height="8" fill="#3C3B6E" />
        </svg>
      );
    case "DE":
      return (
        <svg viewBox="0 0 20 14" className={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="4.67" fill="#111827" />
          <rect y="4.67" width="20" height="4.67" fill="#DD0000" />
          <rect y="9.33" width="20" height="4.67" fill="#FFCE00" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 14" className={FLAG_CLASS} aria-hidden="true">
          <rect width="20" height="14" fill="#012169" />
          <path
            d="M0 0 L20 14 M20 0 L0 14"
            stroke="#FFFFFF"
            strokeWidth="2.4"
          />
          <path d="M10 0 V14 M0 7 H20" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M10 0 V14 M0 7 H20" stroke="#C8102E" strokeWidth="2.2" />
        </svg>
      );
  }
}
