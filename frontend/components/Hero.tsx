"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { checkHealth } from "@/lib/api";
import { Paper } from "@/lib/types";

export default function Hero({
  papers,
  children,
}: {
  papers: Paper[];
  children?: ReactNode;
}) {
  const [ollamaOk, setOllamaOk] = useState<boolean | null>(null);

  useEffect(() => {
    checkHealth()
      .then((h) => setOllamaOk(h.ollama_reachable))
      .catch(() => setOllamaOk(false));
  }, []);

  const totalChunks = papers.reduce((sum, p) => sum + p.num_chunks, 0);

  return (
    <section className="border-b border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-5 py-8 md:grid-cols-2 md:px-8 md:py-10">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent">
            Local research assistant
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-ink md:text-5xl">
            Read papers. Ask questions. Check the source.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted">
            Upload a PDF, ask in plain English, and jump to the exact page behind every answer.
            Runs fully offline.
          </p>
          <p
            className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted"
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
        {children && <div className="w-full">{children}</div>}
      </div>
    </section>
  );
}
