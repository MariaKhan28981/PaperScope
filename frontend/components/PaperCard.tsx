"use client";

import Link from "next/link";
import { Paper } from "@/lib/types";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function PaperCard({
  paper,
  onDelete,
  view,
}: {
  paper: Paper;
  onDelete: (id: string) => void;
  view: "grid" | "list";
}) {
  return (
    <article
      className={`flex min-w-0 flex-col justify-between border border-line bg-surface ${
        view === "grid" ? "min-h-[190px] p-5" : "gap-3 px-4 py-4 sm:flex-row sm:items-center"
      }`}
    >
      <Link
        href={`/chat/${paper.id}`}
        className={`flex min-w-0 flex-1 flex-col ${
          view === "grid" ? "gap-2" : "gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        }`}
      >
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-serif text-lg leading-snug text-ink">
            {paper.title}
          </h3>
          {paper.author && (
            <p className="mt-1 line-clamp-1 text-sm text-muted">{paper.author}</p>
          )}
        </div>
        <div
          className={`flex shrink-0 gap-4 text-xs text-muted ${
            view === "grid" ? "mt-auto pt-3" : "mt-2 sm:mt-0"
          }`}
        >
          <span>{paper.num_pages} pages</span>
          <span>{formatDate(paper.uploaded_at)}</span>
        </div>
      </Link>
      <div className={`${view === "grid" ? "mt-3 border-t border-line pt-3" : ""}`}>
        <button
          type="button"
          onClick={() => onDelete(paper.id)}
          aria-label={`Remove ${paper.title}`}
          className="text-xs text-muted underline underline-offset-4"
        >
          Remove
        </button>
      </div>
    </article>
  );
}
