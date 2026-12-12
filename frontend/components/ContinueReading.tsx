import Link from "next/link";
import { Paper } from "@/lib/types";

export default function ContinueReading({ paper }: { paper: Paper }) {
  return (
    <section className="mb-6 flex flex-col gap-4 border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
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
    </section>
  );
}
