"use client";

import { useEffect, useState } from "react";

export default function UploadingCard({
  filename,
  startedAt,
}: {
  filename: string;
  startedAt: number;
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    function updateElapsed() {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }

    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  return (
    <article
      className="flex min-h-[164px] flex-col justify-center border border-line bg-surface p-4"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent"
        />
        <p className="text-sm font-medium text-ink">Indexing… {elapsedSeconds}s</p>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted">{filename}</p>
    </article>
  );
}
