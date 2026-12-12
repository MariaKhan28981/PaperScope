"use client";

import { useState } from "react";
import Link from "next/link";
import { Paper } from "@/lib/types";

export default function ContinueReading({ paper }: { paper: Paper }) {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <section className="relative mb-5 flex flex-col gap-3 border border-line bg-surface p-4 pr-12 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted">Continue reading</p>
        <h2 className="mt-1 truncate font-serif text-lg text-ink">{paper.title}</h2>
        {paper.author && <p className="mt-0.5 truncate text-sm text-muted">{paper.author}</p>}
      </div>
      <Link
        href={`/chat/${paper.id}`}
        className="w-fit shrink-0 bg-accent px-4 py-2 text-sm font-medium text-surface"
      >
        Resume chat
      </Link>
      <button
        type="button"
        aria-label="Dismiss continue reading"
        onClick={() => setVisible(false)}
        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-sunken hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
          <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
    </section>
  );
}
