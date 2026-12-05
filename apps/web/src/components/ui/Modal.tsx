"use client";

import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "@/components/icons";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidth?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth,
  children,
}: ModalProps) {
  // Close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click-to-dismiss; Esc is handled on window
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[4px]"
      onClick={onClose}
      role="presentation"
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: only stops the backdrop click from closing */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full rounded-[12px] border border-app-border bg-app-surface shadow-2xl overflow-hidden animate-in",
          maxWidth ?? "max-w-[480px]",
        )}
      >
        {title && (
          <div className="flex items-start justify-between gap-4 border-b border-app-border px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-text-primary">
                {title}
              </h2>
              {subtitle && (
                <p className="text-[12px] text-text-secondary mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <IconButton
              label="Close"
              shortcut="Esc"
              size="sm"
              onClick={onClose}
            >
              <X size={16} strokeWidth={1.5} />
            </IconButton>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
