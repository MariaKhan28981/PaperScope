"use client";

import Link from "next/link";
import { BookMarked } from "lucide-react";

export default function Header() {
  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/10">
            <BookMarked className="h-[18px] w-[18px] text-amber-400" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-slate-100">
            ResearchMate
          </span>
        </Link>
      </div>
    </header>
  );
}
