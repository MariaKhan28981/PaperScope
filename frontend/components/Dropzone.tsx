"use client";

import { useRef, useState } from "react";
import { uploadPaper } from "@/lib/api";
import { Paper } from "@/lib/types";

export default function Dropzone({ onUploaded }: { onUploaded: (paper: Paper) => void }) {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Same upload logic as before: validate, call the API, hand the new
  // paper back up to the caller. Nothing about the request/response flow
  // changed, only the surrounding UI.
  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files can be uploaded.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const paper = await uploadPaper(file);
      onUploaded(paper);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      onClick={() => !busy && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
      }}
      className={`flex min-h-[190px] cursor-pointer flex-col items-start justify-center gap-3 border border-dashed p-6 text-left ${
        dragging ? "border-accent bg-surface" : "border-line bg-surface"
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
        <>
          <p className="text-sm font-medium text-ink">Indexing your paper…</p>
          <p className="max-w-[28ch] text-xs leading-5 text-muted">
            Extracting text, chunking, and embedding. This can take a minute on first run.
          </p>
        </>
      ) : (
        <>
          <p className="font-serif text-lg text-ink">Add a paper</p>
          <p className="max-w-[30ch] text-sm leading-5 text-muted">
            Drop a PDF here or select a file to index it in your library.
          </p>
          <span className="border border-line px-3 py-2 text-xs font-medium text-ink">
            Choose PDF
          </span>
        </>
      )}

      {error && (
        <p className="mt-1 text-xs text-ink" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
