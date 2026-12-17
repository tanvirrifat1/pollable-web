"use client";

import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { hueFor } from "@/lib/poll-adapter";
import { useSession } from "@/lib/store/session";

export function Composer() {
  const { ready, signedIn, me } = useSession();
  if (ready && !signedIn)
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-3 text-sm text-gray-600">
        <span>Sign in to create polls, vote and comment.</span>
        <Link href="/login" className="brand-gradient shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold text-white">Sign in</Link>
      </div>
    );

  const name = me ? me.name || me.username : "";
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
      {me ? <Avatar name={name} hue={hueFor(me.username)} src={me.image} size="sm" /> : <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-gray-200" />}
      <Link href="/create" className="flex-1 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-400 hover:bg-gray-100">
        What&apos;s on your mind? Create a poll...
      </Link>
      <Link href="/create" aria-label="Create poll" className="brand-gradient flex h-7 w-7 items-center justify-center rounded-md text-white">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <path d="M12 5v14M5 12h14" />
        </svg>
      </Link>
    </div>
  );
}
