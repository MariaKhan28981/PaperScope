"use client";

import { useEffect, useState } from "react";

interface PdfViewerProps {
  fileUrl: string;
  page: number;
  onPageChange: (page: number) => void;
}

export default function PdfViewer({ fileUrl, page, onPageChange }: PdfViewerProps) {
  const [pageInput, setPageInput] = useState(String(page));

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  function handlePageInput(value: string) {
    setPageInput(value);
    const nextPage = Number(value);
    if (Number.isInteger(nextPage) && nextPage > 0) {
      onPageChange(nextPage);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-sunken">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-3">
        <span className="rounded bg-mark px-2 py-0.5 text-xs text-ink outline outline-1 outline-mark">
          p. {page}
        </span>
        <label htmlFor="pdf-page-input" className="text-xs text-muted">
          Go to page
        </label>
        <input
          id="pdf-page-input"
          aria-label="Go to page"
          type="number"
          min={1}
          value={pageInput}
          onChange={(event) => handlePageInput(event.target.value)}
          className="w-16 border border-line bg-surface px-2 py-1 text-xs text-ink"
        />
      </div>
      <div className="min-h-0 flex-1 outline outline-2 outline-mark outline-offset-[-2px]">
        <iframe
          key={`${fileUrl}-${page}`}
          title="Paper PDF"
          src={`${fileUrl}#page=${page}`}
          className="h-full w-full bg-sunken"
        />
      </div>
    </div>
  );
}
