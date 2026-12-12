"use client";

import { useEffect, useState } from "react";
import { checkHealth } from "@/lib/api";
import { Paper } from "@/lib/types";

export default function Hero({ papers }: { papers: Paper[] }) {
  const [ollamaOk, setOllamaOk] = useState<boolean | null>(null);

  useEffect(() => {
    checkHealth()
      .then((h) => setOllamaOk(h.ollama_reachable))
      .catch(() => setOllamaOk(false));
  }, []);

  const totalChunks = papers.reduce((sum, p) => sum + p.num_chunks, 0);

  return (
    <section className="relative isolate overflow-hidden border-b border-line bg-surface">
      <svg
        aria-hidden="true"
        viewBox="0 0 560 340"
        fill="none"
        className="pointer-events-none absolute -right-12 top-1/2 hidden h-[340px] w-[54%] -translate-y-1/2 text-accent/20 md:block"
      >
        <circle cx="370" cy="170" r="132" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="370" cy="170" r="96" stroke="currentColor" strokeWidth="1" />
        <circle cx="370" cy="170" r="58" stroke="currentColor" strokeWidth="1" />
        <path
          d="M238 170h264M370 38v264M277 77l186 186m0-186L277 263"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M370 38c72 35 115 83 132 132-17 49-60 97-132 132-72-35-115-83-132-132 17-49 60-97 132-132Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="370" cy="38" r="5" fill="currentColor" />
        <circle cx="502" cy="170" r="5" fill="currentColor" />
        <circle cx="370" cy="302" r="5" fill="currentColor" />
        <circle cx="238" cy="170" r="5" fill="currentColor" />
        <circle cx="370" cy="170" r="8" fill="currentColor" />
      </svg>

      <div className="relative mx-auto w-full max-w-6xl px-5 py-8 md:px-8 md:py-10">
        <div className="max-w-3xl">
          <p className="text-xs uppercase tracking-widest text-accent">
            Your Personal Research assistant
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-tight text-ink md:text-4xl">
            Read papers. Ask questions. Check the source.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Upload a PDF, ask in plain English, and jump to the exact page behind every answer.
            Runs fully offline.
          </p>
          <p
            className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted"
            aria-live="polite"
          >
            <span>
              {papers.length} {papers.length === 1 ? "paper" : "papers"} ·{" "}
              {totalChunks.toLocaleString()} chunks
            </span>
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                ollamaOk === null ? "bg-muted" : ollamaOk ? "bg-success" : "bg-danger"
              }`}
            />
            <span>
              {ollamaOk === null ? "Checking Ollama…" : `Ollama ${ollamaOk ? "online" : "offline"}`}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
