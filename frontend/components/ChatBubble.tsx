import { ChatMessage } from "@/lib/types";

export default function ChatBubble({
  message,
  onSelectPage,
}: {
  message: ChatMessage;
  onSelectPage: (page: number) => void;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] border border-line bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">
          {message.content}
        </div>
      </div>
    );
  }

  const sources = message.sources ?? [];
  const sourcePages = new Set(sources.map((source) => source.page));
  const contentParts = message.content.split(/(\[p\.\s*\d+\])/gi);
  const citations = contentParts.map((part, index) => {
    const match = part.match(/^\[p\.\s*(\d+)\]$/i);
    if (!match) return <span key={index}>{part}</span>;

    const page = Number(match[1]);
    if (!sourcePages.has(page)) return <span key={index}>{part}</span>;

    return (
      <button
        key={index}
        type="button"
        onClick={() => onSelectPage(page)}
        className="mx-0.5 inline border-b border-accent font-medium text-accent"
        aria-label={`Open page ${page} in the paper`}
      >
        p. {page}
      </button>
    );
  });

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[95%] text-sm leading-6 text-ink">
        <p className="whitespace-pre-wrap">{citations}</p>
        {sources.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted">Sources</span>
            {sources.map((source) => (
              <button
                key={`${source.source}-${source.page}`}
                type="button"
                onClick={() => onSelectPage(source.page)}
                className="border border-line bg-surface px-2 py-1 text-accent"
                aria-label={`Open page ${source.page} in the paper`}
              >
                p. {source.page}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
