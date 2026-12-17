import { Globe } from "@/components/icons";

/** Regional-indicator emoji for an ISO-3166 alpha-2 code ("IN" → 🇮🇳); null when it isn't one. */
function flagEmoji(code: string) {
  if (!/^[A-Z]{2}$/.test(code) || code === "XX") return null;
  return String.fromCodePoint(
    ...Array.from(code, (c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

export function FlagIcon({ code }: { code: string }) {
  const emoji = flagEmoji(code.toUpperCase());
  if (!emoji) {
    return (
      <span className="inline-flex h-3.5 w-5 items-center justify-center rounded-[2px] border border-app-border bg-app-surface-secondary text-text-secondary shrink-0">
        <Globe size={10} strokeWidth={1.75} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex w-5 shrink-0 justify-center text-[14px] leading-none"
    >
      {emoji}
    </span>
  );
}
