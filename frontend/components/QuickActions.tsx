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
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {SUGGESTIONS.map((suggestion) => (
        <button
          key={suggestion}
          onClick={() => onSelect(suggestion)}
          disabled={disabled}
          className="border-b border-line py-1 text-xs text-muted disabled:opacity-50"
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
}
