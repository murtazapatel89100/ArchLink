// Global keyboard shortcuts (mirrors the design): Ctrl/Cmd+K palette, Ctrl+Shift+L quick shorten,
// N new link when not typing. Returns a disposer.

export interface ShortcutHandlers {
  toggleCommandPalette: () => void;
  quickShorten: () => void;
  newLink: () => void;
}

const isTypingTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  const tag = el?.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!el?.isContentEditable;
};

export function installShortcuts(handlers: ShortcutHandlers) {
  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const mod = e.ctrlKey || e.metaKey;

    if (mod && !e.shiftKey && key === "k") {
      e.preventDefault();
      handlers.toggleCommandPalette();
    } else if (mod && e.shiftKey && key === "l") {
      e.preventDefault();
      handlers.quickShorten();
    } else if (!mod && !e.altKey && key === "n" && !isTypingTarget(e.target)) {
      e.preventDefault();
      handlers.newLink();
    }
  };

  window.addEventListener("keydown", onKeyDown);
  return () => window.removeEventListener("keydown", onKeyDown);
}
