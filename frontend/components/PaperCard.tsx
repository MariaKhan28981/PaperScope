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
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <article
      className={`group relative min-w-0 border border-line bg-surface shadow-sm hover:shadow-md ${
        view === "grid" ? "min-h-[190px]" : "min-h-[116px]"
      }`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${stripeForPaper(paper.id)}`}
      />
      <Link
        href={`/chat/${paper.id}`}
        className={`flex h-full min-w-0 flex-col gap-4 p-5 pt-6 pr-14 ${
          view === "list" ? "sm:flex-row sm:items-center sm:justify-between" : ""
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
          ref={menuButtonRef}
          type="button"
          aria-label={`More options for ${paper.title}`}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="h-8 w-8 text-lg leading-none text-muted hover:bg-sunken hover:text-ink"
        >
          ⋯
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-1 min-w-32 border border-line bg-surface p-1"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setConfirmOpen(true);
              }}
              className="w-full px-3 py-2 text-left text-sm text-danger hover:bg-sunken"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Remove this paper?"
        description={`“${paper.title}” and its conversation will be removed from your library.`}
        confirmLabel="Remove paper"
        returnFocusRef={menuButtonRef}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(paper.id);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  );
}
