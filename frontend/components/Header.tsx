"use client";

import Link from "next/link";

export default function Header() {
  return (
    <header className="border-b border-accent-hover bg-accent">
      <div className="mx-auto flex h-12 max-w-[1600px] items-center justify-between px-5 md:px-8">
        <Link
          href="/"
          data-modal-focus-fallback
          className="rounded-sm font-semibold tracking-tight text-surface"
        >
          Paper<span className="text-mark">Scope</span>
        </Link>
        <span className="text-xs text-surface/75">Research workspace</span>
      </div>
    </header>
  );
}
