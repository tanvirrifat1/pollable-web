"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

/** Slim header with a Back button, used by pages that sit outside the main app shell. */
export function PageHeader({ title, showBackLabel = true, right, className = "" }: { title?: string; showBackLabel?: boolean; right?: ReactNode; className?: string }) {
  const router = useRouter();
  const back = () => (window.history.length > 1 ? router.back() : router.push("/"));

  return (
    <header className={`sticky top-0 z-20 border-b border-gray-100 ${className || "bg-white/90 backdrop-blur"}`}>
      <div className="mx-auto grid h-14 max-w-5xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
        <button type="button" onClick={back} className="flex items-center gap-2 justify-self-start rounded-md px-2 py-1 text-xs text-gray-800 hover:bg-black/5" aria-label="Back">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          {showBackLabel && "Back"}
        </button>
        {title ? <h1 className="text-sm font-semibold text-gray-900">{title}</h1> : <span />}
        <div className="justify-self-end">{right}</div>
      </div>
    </header>
  );
}
