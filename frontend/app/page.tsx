"use client";

import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import SearchBar from "@/components/SearchBar";
import PaperCard from "@/components/PaperCard";
import Dropzone from "@/components/Dropzone";
import HowItWorks from "@/components/HowItWorks";
import ContinueReading from "@/components/ContinueReading";
import UploadingCard from "@/components/UploadingCard";
import { deletePaper, fetchPapers } from "@/lib/api";
import { Paper } from "@/lib/types";

type SortMode = "recent" | "title" | "pages";
type LibraryView = "grid" | "list";

interface PendingUpload {
  id: string;
  filename: string;
  startedAt: number;
}

export default function LibraryPage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("recent");
  const [view, setView] = useState<LibraryView>("grid");
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [lastPaperId, setLastPaperId] = useState<string | null>(null);

  useEffect(() => {
    fetchPapers()
      .then(setPapers)
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Failed to load your library.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    try {
      setLastPaperId(window.localStorage.getItem("lastPaperId"));
    } catch (cause) {
      console.warn("Could not read the last opened paper from local storage.", cause);
    }
  }, []);

  const lastReadPaper = papers.find((paper) => paper.id === lastPaperId);

  function handleUploadStarted(file: File) {
    const uploadId = window.crypto.randomUUID();
    setPendingUploads((current) => [
      ...current,
      { id: uploadId, filename: file.name, startedAt: Date.now() },
    ]);
    return uploadId;
  }

  function handleUploadSuccess(paper: Paper, uploadId: string) {
    setPendingUploads((current) => current.filter((upload) => upload.id !== uploadId));
    setPapers((current) => [paper, ...current.filter((item) => item.id !== paper.id)]);
  }

  function handleUploadFailure(uploadId: string) {
    setPendingUploads((current) => current.filter((upload) => upload.id !== uploadId));
  }

  async function handleDelete(id: string) {
    const paperToRemove = papers.find((paper) => paper.id === id);
    if (!paperToRemove) return;

    setPapers((current) => current.filter((paper) => paper.id !== id));
    setError(null);
    try {
      await deletePaper(id);
      if (lastPaperId === id) {
        setLastPaperId(null);
        try {
          window.localStorage.removeItem("lastPaperId");
        } catch (cause) {
          console.warn("Could not clear the last opened paper from local storage.", cause);
        }
      }
    } catch (cause) {
      setPapers((current) => [
        paperToRemove,
        ...current.filter((paper) => paper.id !== paperToRemove.id),
      ]);
      setError(cause instanceof Error ? cause.message : "Failed to remove paper.");
    }
  }

  const filteredPapers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = papers.filter(
      (paper) =>
        !normalizedQuery ||
        paper.title.toLowerCase().includes(normalizedQuery) ||
        paper.author.toLowerCase().includes(normalizedQuery),
    );

    return [...filtered].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "pages") return b.num_pages - a.num_pages;
      return b.uploaded_at.localeCompare(a.uploaded_at);
    });
  }, [papers, query, sortBy]);

  const dropzoneProps = {
    disabled: pendingUploads.length > 0,
    onUploadStarted: handleUploadStarted,
    onUploaded: handleUploadSuccess,
    onUploadFailed: handleUploadFailure,
  };

  return (
    <div className="min-h-dvh bg-canvas">
      <Header />
      <Hero papers={papers}>
        {!loading && papers.length > 0 && <Dropzone {...dropzoneProps} variant="hero" />}
      </Hero>

      <main className="mx-auto w-full max-w-6xl px-5 py-7 md:px-8">
        {error && (
          <p className="mb-5 border border-danger bg-surface p-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-muted" role="status">
            Loading your library…
          </p>
        ) : papers.length === 0 ? (
          <>
            {papers.length <= 3 && <HowItWorks />}
            <Dropzone {...dropzoneProps} variant="empty" />
            {pendingUploads.map((upload) => (
              <div key={upload.id} className="mt-3">
                <UploadingCard filename={upload.filename} startedAt={upload.startedAt} />
              </div>
            ))}
          </>
        ) : (
          <>
            {lastReadPaper && <ContinueReading paper={lastReadPaper} />}
            {papers.length <= 3 && <HowItWorks />}

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="w-full sm:max-w-sm">
                <SearchBar value={query} onChange={setQuery} />
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
                <label className="flex items-center gap-2 text-xs text-muted">
                  Sort
                  <select
                    value={sortBy}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "recent" || value === "title" || value === "pages") {
                        setSortBy(value);
                      }
                    }}
                    className="border border-line bg-surface px-2 py-2.5 text-xs text-ink"
                  >
                    <option value="recent">Recently added</option>
                    <option value="title">Title</option>
                    <option value="pages">Most pages</option>
                  </select>
                </label>
                <div className="flex border border-line" role="group" aria-label="Library view">
                  {(["grid", "list"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setView(option)}
                      aria-pressed={view === option}
                      className={`px-3 py-2.5 text-xs capitalize ${
                        view === option ? "bg-sunken text-ink" : "bg-surface text-muted"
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
              <Dropzone {...dropzoneProps} variant="grid" />
              {pendingUploads.map((upload) => (
                <UploadingCard
                  key={upload.id}
                  filename={upload.filename}
                  startedAt={upload.startedAt}
                />
              ))}
              {filteredPapers.map((paper) => (
                <PaperCard
                  key={paper.id}
                  paper={paper}
                  onDelete={handleDelete}
                  view={view}
                />
              ))}
            </div>

            {filteredPapers.length === 0 && (
              <p className="mt-6 border border-line bg-surface p-5 text-sm text-muted">
                No papers match &apos;{query}&apos;.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
