"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy: string;
  returnFocusRef?: RefObject<HTMLElement>;
}

const FOCUSABLE_ELEMENTS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Minimal accessible modal: renders via a portal, traps focus on mount,
 * closes on Escape or backdrop click, and restores focus to the trigger
 * element on close. Deliberately dependency-free (no Radix) to keep the
 * install surface small, while covering the same a11y basics.
 */
export default function Modal({
  open,
  onClose,
  children,
  labelledBy,
  returnFocusRef,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<Element | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const preferredFocusTarget = returnFocusRef?.current;
    triggerRef.current = document.activeElement;
    const focusableElements = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS) ?? [],
    ).filter((element) => element.getClientRects().length > 0);
    (focusableElements[0] ?? dialogRef.current)?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }

      if (e.key !== "Tab") return;
      const dialog = dialogRef.current;
      const focusable = Array.from(
        dialog?.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS) ?? [],
      ).filter((element) => element.getClientRects().length > 0);
      if (!dialog || focusable.length === 0) {
        e.preventDefault();
        dialog?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (activeElement === dialog) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!dialog.contains(activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (preferredFocusTarget?.isConnected) {
        preferredFocusTarget.focus();
      } else if (
        triggerRef.current instanceof HTMLElement &&
        triggerRef.current.isConnected
      ) {
        triggerRef.current.focus();
      } else {
        document
          .querySelector<HTMLElement>("[data-modal-focus-fallback]")
          ?.focus();
      }
    };
  }, [open, returnFocusRef]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="relative w-full max-w-sm border border-line bg-surface p-6 focus:outline-none"
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
