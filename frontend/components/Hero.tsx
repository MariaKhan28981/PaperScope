"use client";

import { useEffect, useState } from "react";
import { FileStack, Layers, Activity } from "lucide-react";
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

  const stats = [
    {
      label: "Papers Indexed",
      value: papers.length,
      icon: FileStack,
    },
    {
      label: "Total Chunks",
      value: totalChunks.toLocaleString(),
      icon: Layers,
    },
    {
      label: "System Status",
      value: ollamaOk === null ? "Checking…" : ollamaOk ? "Online" : "Offline",
      icon: Activity,
      tone: ollamaOk === null ? "slate" : ollamaOk ? "emerald" : "red",
    },
  ] as const;

  return (
    <section className="mb-10">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
        Your papers,{" "}
        <span className="bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-transparent">
          instantly searchable
        </span>
      </h1>
      <p className="mt-3 max-w-xl text-sm text-slate-400">
        Upload a paper once — it stays indexed here, so you can come back and keep asking
        questions whenever you need to.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3"
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                tone === "emerald"
                  ? "bg-emerald-500/10 text-emerald-400"
                  : tone === "red"
                  ? "bg-red-500/10 text-red-400"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-lg font-semibold leading-none text-slate-100">{value}</p>
              <p className="mt-1 text-xs text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
