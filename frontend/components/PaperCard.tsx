"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Paper } from "@/lib/types";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const STRIPE_COLORS = [
  "bg-accent",
  "bg-success",
  "bg-danger",
  "bg-mark",
  "bg-muted",
  "bg-sunken",
] as const;

function stripeForPaper(id: string) {
  let hash = 0;
  for (const character of id) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return STRIPE_COLORS[hash % STRIPE_COLORS.length];
}

function formatDate(iso: string) {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const removeButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <article
      className={`group relative min-w-0 border border-line bg-surface shadow-sm hover:shadow-md ${
        view === "grid" ? "min-h-[164px]" : "min-h-[104px]"
      }`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${stripeForPaper(paper.id)}`}
      />
      <Link
        href={`/chat/${paper.id}`}
        className={`flex h-full min-w-0 flex-col gap-3 p-4 pt-5 pr-12 ${
          view === "list" ? "sm:flex-row sm:items-center sm:justify-between" : ""
        }`}
      >
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-serif text-base leading-snug text-ink">
            {paper.title}
          </h3>
          {paper.author && (
            <p className="mt-1 line-clamp-1 text-sm text-muted">{paper.author}</p>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="bg-sunken px-2 py-1">{paper.num_pages} pages</span>
          <span className="bg-sunken px-2 py-1">{paper.num_chunks} chunks</span>
          <span className="px-1 py-1">{formatDate(paper.uploaded_at)}</span>
          <span className="ml-auto whitespace-nowrap text-accent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
            Open →
          </span>
        </div>
      </Link>

      <div className="absolute right-2 top-2 z-10">
        <button
          ref={removeButtonRef}
          type="button"
          aria-label={`Remove ${paper.title}`}
          onClick={() => setConfirmOpen(true)}
          className="flex h-8 w-8 items-center justify-center text-muted hover:bg-sunken hover:text-danger"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <path d="M4.5 6h11m-9.5 0 .6 10h6.8L14 6M8 6V4.5h4V6m-3 3v4m2-4v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Remove this paper?"
        description={`“${paper.title}” and its conversation will be removed from your library.`}
        confirmLabel="Remove paper"
        returnFocusRef={removeButtonRef}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(paper.id);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  );
}
