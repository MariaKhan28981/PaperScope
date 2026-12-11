"use client";

import { useEffect, useRef } from "react";
import { ArrowUp } from "lucide-react";

const MAX_HEIGHT_PX = 160;

export default function ChatInput({
  value,
  onChange,
  onSend,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // JS-based auto-resize (works everywhere, unlike CSS field-sizing which
  // isn't supported in every browser yet).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [value]);

  return (
    <div className="flex items-end gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-2 shadow-lg shadow-black/20 focus-within:border-amber-400/40">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Enter submits, Shift+Enter inserts a newline -- standard chat
          // input behavior.
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
        rows={1}
        placeholder="Ask something about this paper…"
        className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none"
      />
      <button
        onClick={onSend}
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950 transition-all hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-600"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </div>
  );
}
