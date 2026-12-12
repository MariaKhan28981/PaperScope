"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChatMessage } from "@/lib/types";

export default function ChatBubble({
  message,
  onSelectPage,
}: {
  message: ChatMessage;
  onSelectPage: (page: number) => void;
}) {
  const [copyLabel, setCopyLabel] = useState("Copy");

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Copy unavailable");
    }
  }

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-accent px-4 py-3 text-sm leading-6 text-surface">
          {message.content}
        </div>
      </div>
    );
  }

  const sources = message.sources ?? [];
  const sourcePages = [...new Set(sources)].sort((a, b) => a - b);
  return (
    <div className="flex justify-start">
      <div className="group relative max-w-[85%] bg-sunken p-3 text-sm leading-6 text-ink">
        <button
          type="button"
          onClick={copyAnswer}
          aria-label="Copy assistant answer"
          className="absolute right-2 top-2 text-xs text-muted opacity-0 group-hover:opacity-100 focus:opacity-100"
        >
          {copyLabel}
        </button>
        <div className="prose prose-sm max-w-none pr-10 prose-headings:font-serif prose-headings:text-ink prose-p:text-ink prose-li:text-ink prose-strong:text-ink prose-a:text-accent prose-code:text-ink">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
        </div>
        {sourcePages.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-muted">Sources</span>
            {sourcePages.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => onSelectPage(page)}
                className="rounded bg-mark px-2 py-0.5 text-xs text-ink"
                aria-label={`Open page ${page} in the paper`}
              >
                p. {page}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
