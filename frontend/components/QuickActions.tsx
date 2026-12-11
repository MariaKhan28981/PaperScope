"use client";

const SUGGESTIONS = [
  { emoji: "⚡", label: "Summarize methodology" },
  { emoji: "⚠️", label: "List key limitations" },
  { emoji: "📊", label: "Key experimental findings" },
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
      {SUGGESTIONS.map((s) => (
        <button
          key={s.label}
          onClick={() => onSelect(s.label)}
          disabled={disabled}
          className="flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 disabled:opacity-40"
        >
          <span>{s.emoji}</span>
          {s.label}
        </button>
      ))}
    </div>
  );
}
