import { AlertCircle } from "@/components/icons";
import { Button } from "./Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  return (
    <Modal open={props.open} onClose={props.onClose} maxWidth="max-w-[400px]">
      <div class="flex items-start gap-3">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error/12 text-error border border-error/25">
          <AlertCircle size={18} strokeWidth={1.75} />
        </div>
        <div class="min-w-0">
          <h3 class="text-[15px] font-semibold text-text-primary">{props.title}</h3>
          <p class="mt-1 text-[13px] leading-relaxed text-text-secondary">{props.description}</p>
        </div>
      </div>
      <div class="mt-5 flex items-center justify-end gap-2">
        <Button variant="secondary" onClick={() => props.onClose()}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            props.onConfirm();
            props.onClose();
          }}
        >
          {props.confirmLabel ?? "Confirm"}
        </Button>
      </div>
    </Modal>
  );
}
