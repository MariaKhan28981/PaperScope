"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { uploadPaper } from "@/lib/api";
import { Paper } from "@/lib/types";

interface DropzoneProps {
  disabled?: boolean;
  variant?: "hero" | "grid" | "empty";
  onUploadStarted: (file: File) => string;
  onUploaded: (paper: Paper, uploadId: string) => void;
  onUploadFailed: (uploadId: string) => void;
}

const VARIANT_CLASSES = {
  hero: "min-h-[260px] p-6",
  grid: "min-h-[164px] p-4",
  empty: "min-h-[320px] p-8 md:items-center md:text-center",
} as const;

export default function Dropzone({
  disabled = false,
  variant = "grid",
  onUploadStarted,
  onUploaded,
  onUploadFailed,
}: DropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file || disabled || busy) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files can be uploaded.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    const uploadId = onUploadStarted(file);
    setBusy(true);
    try {
      const paper = await uploadPaper(file);
      onUploaded(paper, uploadId);
    } catch (err) {
      onUploadFailed(uploadId);
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled && !busy) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled && !busy) void handleFile(e.dataTransfer.files?.[0]);
      }}
      onClick={(event) => {
        if (event.target !== inputRef.current && !disabled && !busy) {
          inputRef.current?.click();
        }
      }}
      role="button"
      aria-disabled={disabled || busy}
      tabIndex={disabled || busy ? -1 : 0}
      onKeyDown={(e) => {
        if (!disabled && !busy && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`flex w-full cursor-pointer flex-col items-start justify-center gap-3 border border-dashed bg-surface text-left ${
        VARIANT_CLASSES[variant]
      } ${
        dragging ? "border-accent bg-accent-soft" : "border-line"
      } ${
        disabled || busy ? "cursor-not-allowed opacity-60" : ""
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {busy ? (
        <div className="flex items-center gap-3" role="status" aria-live="polite">
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-accent"
          />
          <p className="text-sm font-medium text-ink">Processing paper…</p>
        </div>
      ) : (
        <>
          <p className="font-serif text-xl text-ink">Add a research paper</p>
          <p className="max-w-[30ch] text-sm leading-5 text-muted">
            Drop a PDF here or choose a file to index it locally.
          </p>
          <span className="bg-accent px-4 py-2 text-sm font-medium text-surface">
            Choose PDF
          </span>
        </>
      )}
      {busy && (
        <p className="max-w-[28ch] text-xs leading-5 text-muted">
          Uploading and indexing your paper. This may take a moment.
        </p>
      )}
    </div>
  );
}
