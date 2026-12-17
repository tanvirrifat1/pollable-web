"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PollCard } from "@/components/feed/PollCard";
import { toPoll } from "@/lib/poll-adapter";
import { useGetPollQuery } from "@/lib/store/api";
import { useAuthReady } from "@/lib/store/session";

export function PollDetail({ id }: { id: string }) {
  const router = useRouter();
  // Poll ids are numbers; anything else can't be a poll.
  const remoteId = /^\d+$/.test(id) ? Number(id) : null;
  const ready = useAuthReady();
  const { data, isLoading } = useGetPollQuery(remoteId ?? 0, { skip: remoteId === null || !ready });
  const poll = data && toPoll(data);
  const loading = remoteId !== null && (!ready || isLoading);

  return (
    <main className="max-w-2xl">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
        className="mb-4 inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M19 12H5M11 18l-6-6 6-6" />
        </svg>
        Back
      </button>
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-gray-100 bg-white" aria-label="Loading poll" />
      ) : poll ? (
        <PollCard poll={poll} defaultShowComments />
      ) : (
        <div className="rounded-xl border border-dashed border-gray-200 px-6 py-16 text-center">
          <p className="text-sm font-semibold text-gray-900">This poll isn&apos;t available</p>
          <p className="mt-1 text-xs text-gray-500">It may have been deleted, or the link is wrong.</p>
          <Link href="/" className="brand-gradient mt-4 inline-block rounded-md px-4 py-2 text-xs font-semibold text-white">Back to Home</Link>
        </div>
      )}
    </main>
  );
}
