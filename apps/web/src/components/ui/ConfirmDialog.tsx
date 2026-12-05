"use client";

import { AlertCircle } from "@/components/icons";
import { Button } from "./Button";
import { Modal } from "./Modal";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-[400px]">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error/12 text-error border border-error/25">
          <AlertCircle size={18} strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-text-primary">
            {title}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
