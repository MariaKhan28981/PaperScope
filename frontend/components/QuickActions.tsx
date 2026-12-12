"use client";

const SUGGESTIONS = [
  "Summarize the methodology",
  "List the key limitations",
  "What are the main experimental findings?",
] as const;

export default function QuickActions({
  onSelect,
  disabled,
}: {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {SUGGESTIONS.map((suggestion) => (
        <button
          type="button"
          key={suggestion}
          onClick={() => onSelect(suggestion)}
          disabled={disabled}
          className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:border-accent hover:bg-accent-soft disabled:opacity-50"
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
}
