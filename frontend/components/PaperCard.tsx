"use client";

import Link from "next/link";
import { FileText, Layers, Calendar, Trash2 } from "lucide-react";
import { Paper } from "@/lib/types";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function PaperCard({
  paper,
  onDelete,
}: {
  paper: Paper;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="group relative rounded-2xl bg-gradient-to-b from-slate-800 to-slate-800/40 p-px transition-all duration-200 hover:from-amber-400/40 hover:to-slate-800/40">
      <div className="flex h-full flex-col justify-between rounded-2xl bg-slate-900 p-5 transition-colors">
        <Link href={`/chat/${paper.id}`} className="flex flex-1 flex-col gap-3">
          <div className="flex items-start justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-amber-400/80 transition-colors group-hover:bg-amber-400/10">
              <FileText className="h-[18px] w-[18px]" />
            </div>
          </div>

          <h3 className="line-clamp-3 text-[15px] font-semibold leading-snug text-slate-100">
            {paper.title}
          </h3>

          {paper.author && (
            <p className="line-clamp-1 text-xs text-slate-500">{paper.author}</p>
          )}

          <div className="mt-auto flex items-center gap-3 pt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              {paper.num_pages}p
            </span>
            <span className="flex items-center gap-1">
              <Layers className="h-3.5 w-3.5" />
              {paper.num_chunks} chunks
            </span>
          </div>
        </Link>

        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
          <span className="flex items-center gap-1 text-[11px] text-slate-600">
            <Calendar className="h-3 w-3" />
            {formatDate(paper.uploaded_at)}
          </span>
          <button
            onClick={(e) => {
              e.preventDefault();
              onDelete(paper.id);
            }}
            aria-label={`Remove ${paper.title}`}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
