"use client";

import { useRef, useState } from "react";
import { UploadCloud, Loader2, FileWarning } from "lucide-react";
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
      className={`group flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
        dragging
          ? "border-amber-400 bg-amber-400/5 scale-[1.01]"
          : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70"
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
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
          <p className="text-sm font-medium text-slate-200">Indexing your paper…</p>
          <p className="max-w-[28ch] text-xs text-slate-500">
            Extracting text, chunking, and embedding. This can take a minute on first run.
          </p>
        </>
      ) : (
        <>
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-full transition-colors ${
              dragging ? "bg-amber-400/15" : "bg-slate-800 group-hover:bg-slate-700"
            }`}
          >
            <UploadCloud
              className={`h-7 w-7 transition-colors ${
                dragging ? "text-amber-400" : "text-slate-400 group-hover:text-slate-200"
              }`}
            />
          </div>
          <p className="text-sm font-semibold text-slate-100">Upload Research Paper</p>
          <p className="max-w-[30ch] text-xs text-slate-500">
            Drag &amp; drop a PDF here, or click to browse
          </p>
        </>
      )}

      {error && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-red-400">
          <FileWarning className="h-3.5 w-3.5" />
          {error}
        </p>
      )}
    </div>
  );
}
