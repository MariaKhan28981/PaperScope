"use client";

import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import SearchBar from "@/components/SearchBar";
import PaperCard from "@/components/PaperCard";
import Dropzone from "@/components/Dropzone";
import { deletePaper, fetchPapers } from "@/lib/api";
import { Paper } from "@/lib/types";

type SortMode = "recent" | "title" | "author";

export default function LibraryPage() {
  // Same data + handlers as before: fetch on mount, optimistic delete.
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");

  useEffect(() => {
    fetchPapers()
      .then(setPapers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id: string) {
    const prev = papers;
    setPapers((p) => p.filter((paper) => paper.id !== id));
    try {
      await deletePaper(id);
    } catch (e) {
      setPapers(prev);
      setError(e instanceof Error ? e.message : "Failed to remove paper.");
    }
  }

  // Client-side filter only -- no new API surface, just narrows what's
  // already been fetched.
  const filteredPapers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = papers.filter(
      (paper) =>
        !q ||
        paper.title.toLowerCase().includes(q) ||
        paper.author.toLowerCase().includes(q)
    );
    return [...filtered].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "author") return a.author.localeCompare(b.author);
      return b.uploaded_at.localeCompare(a.uploaded_at);
    });
  }, [papers, query, sortBy]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8">
        <Hero papers={papers} />

        {error && (
          <p className="mb-6 border border-line bg-surface p-3 text-sm text-ink" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-muted">Loading your library…</p>
        ) : (
          <>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="w-full sm:max-w-sm">
                <SearchBar value={query} onChange={setQuery} />
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
                <label className="flex items-center gap-2 text-xs text-muted">
                  Sort
                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortMode)}
                    className="border border-line bg-surface px-2 py-2 text-xs text-ink"
                  >
                    <option value="recent">Recently added</option>
                    <option value="title">Title</option>
                    <option value="author">Author</option>
                  </select>
                </label>
                <div className="flex border border-line" role="group" aria-label="Library view">
                  {(["grid", "list"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setView(option)}
                      aria-pressed={view === option}
                      className={`px-3 py-2 text-xs capitalize ${
                        view === option ? "bg-surface-muted text-ink" : "bg-surface text-muted"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              className={
                view === "grid"
                  ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-2"
              }
            >
              <Dropzone onUploaded={(paper) => setPapers((prev) => [paper, ...prev])} />
              {filteredPapers.map((paper) => (
                <PaperCard
                  key={paper.id}
                  paper={paper}
                  onDelete={handleDelete}
                  view={view}
                />
              ))}
            </div>

            {papers.length > 0 && filteredPapers.length === 0 && (
              <div className="mt-8 border border-line bg-surface p-5 text-sm text-muted">
                No papers match “{query}”.
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
