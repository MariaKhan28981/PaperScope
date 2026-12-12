"use client";

export default function AgentLoader() {
  return (
    <div className="flex items-center gap-1 text-sm text-muted" role="status" aria-live="polite">
      Searching the paper
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="animate-bounce"
            style={{ animationDelay: `${dot * 100}ms` }}
          >
            .
          </span>
        ))}
      </span>
    </div>
  );
}
