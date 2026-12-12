"use client";

import type { RefObject } from "react";
import Modal from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  returnFocusRef?: RefObject<HTMLElement>;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  returnFocusRef,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      labelledBy="confirm-dialog-title"
      returnFocusRef={returnFocusRef}
    >
      <div>
        <h2 id="confirm-dialog-title" className="text-base font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="border border-line px-4 py-2 text-sm font-medium text-ink disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="bg-accent px-4 py-2 text-sm font-medium text-surface disabled:opacity-50"
        >
          {busy ? "Clearing…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
