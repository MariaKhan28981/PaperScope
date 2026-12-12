"use client";

import Link from "next/link";

export default function Header() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-12 max-w-[1600px] items-center justify-between px-5 md:px-8">
        <Link
          href="/"
          data-modal-focus-fallback
          className="font-semibold tracking-tight text-ink"
        >
          PaperScope
        </Link>
        <span className="text-xs text-muted">Research workspace</span>
      </div>
    </header>
  );
}
