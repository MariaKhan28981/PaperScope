"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, SearchX } from "lucide-react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import SearchBar from "@/components/SearchBar";
import PaperCard from "@/components/PaperCard";
import Dropzone from "@/components/Dropzone";
import { deletePaper, fetchPapers } from "@/lib/api";
import { Paper } from "@/lib/types";

export default function LibraryPage() {
  // Same data + handlers as before: fetch on mount, optimistic delete.
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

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
    if (!q) return papers;
    return papers.filter(
      (p) => p.title.toLowerCase().includes(q) || p.author.toLowerCase().includes(q)
    );
  }, [papers, query]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Hero papers={papers} />

        {error && (
          <p className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading your library…
          </div>
        ) : (
          <>
            {papers.length > 0 && (
              <div className="mb-6 max-w-md">
                <SearchBar value={query} onChange={setQuery} />
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Dropzone onUploaded={(p) => setPapers((prev) => [p, ...prev])} />
              {filteredPapers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} onDelete={handleDelete} />
              ))}
            </div>

            {papers.length > 0 && filteredPapers.length === 0 && (
              <div className="mt-8 flex flex-col items-center gap-2 text-center text-slate-500">
                <SearchX className="h-6 w-6" />
                <p className="text-sm">No papers match "{query}".</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
