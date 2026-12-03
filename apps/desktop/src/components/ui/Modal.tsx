import type { JSX } from "@solidjs/web";
import { Portal } from "@solidjs/web";
import { createEffect, Show } from "solid-js";
import { X } from "@/components/icons";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidth?: string;
  children: JSX.Element;
}

export function Modal(props: ModalProps) {
  // Close on Escape while open.
  createEffect(
    () => props.open,
    (open) => {
      if (!open) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") props.onClose();
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    },
  );

  return (
    <Show when={props.open}>
      <Portal>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click-to-dismiss; Esc is handled on window */}
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[4px]"
          onClick={() => props.onClose()}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={props.title}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            class={cn(
              "w-full rounded-[12px] border border-app-border bg-app-surface shadow-2xl overflow-hidden animate-in",
              props.maxWidth ?? "max-w-[480px]",
            )}
          >
            <Show when={props.title}>
              <div class="flex items-start justify-between gap-4 border-b border-app-border px-5 py-4">
                <div>
                  <h2 class="text-[15px] font-semibold text-text-primary">{props.title}</h2>
                  <Show when={props.subtitle}>
                    <p class="text-[12px] text-text-secondary mt-0.5">{props.subtitle}</p>
                  </Show>
                </div>
                <IconButton label="Close" shortcut="Esc" size="sm" onClick={() => props.onClose()}>
                  <X size={16} strokeWidth={1.5} />
                </IconButton>
              </div>
            </Show>
            <div class="p-5">{props.children}</div>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
