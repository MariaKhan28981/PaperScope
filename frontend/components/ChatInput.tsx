"use client";

import { useEffect, useRef } from "react";

const MAX_HEIGHT_PX = 120;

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
    <div className="flex items-end gap-2 border border-line bg-surface p-2 focus-within:ring-2 focus-within:ring-accent/30">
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
        className="max-h-[120px] flex-1 resize-none bg-transparent px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-muted focus:outline-none"
      />
      <button
        type="button"
        onClick={onSend}
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        className="shrink-0 bg-accent px-4 py-2 text-sm font-medium text-surface disabled:cursor-not-allowed disabled:bg-accent/40"
      >
        Ask
      </button>
    </div>
  );
}
