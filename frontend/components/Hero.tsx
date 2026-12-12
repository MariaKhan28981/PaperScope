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
    <section className="mb-8 border-b border-line pb-5">
      <h1 className="font-serif text-3xl leading-tight text-ink">Research library</h1>
      <p className="mt-2 text-sm text-muted" aria-live="polite">
        {papers.length} {papers.length === 1 ? "paper" : "papers"} ·{" "}
        {totalChunks.toLocaleString()} chunks ·{" "}
        {ollamaOk === null ? "Checking Ollama…" : `Ollama ${ollamaOk ? "online" : "offline"}`}
      </p>
    </section>
  );
}
