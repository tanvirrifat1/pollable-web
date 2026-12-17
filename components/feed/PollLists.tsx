"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import Link from "next/link";
import { toPoll } from "@/lib/poll-adapter";
import { errorMessage, useGetFeedInfiniteQuery, useGetSavedPollsQuery } from "@/lib/store/api";
import { useAppSelector } from "@/lib/store/hooks";
import { useAuthReady, useSession } from "@/lib/store/session";
import { PollCard } from "./PollCard";

function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">{children}</div>;
}

function PollSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-gray-100 bg-white p-4" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-gray-200" />
        <div className="space-y-1.5">
          <div className="h-3 w-28 rounded bg-gray-200" />
          <div className="h-2.5 w-16 rounded bg-gray-100" />
        </div>
      </div>
      <div className="mt-4 h-3.5 w-3/4 rounded bg-gray-200" />
      <div className="mt-4 space-y-2">
        <div className="h-9 rounded-lg bg-gray-100" />
        <div className="h-9 rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}

/** Home feed from the backend, loaded page by page as the user scrolls. */
export function HomeFeed() {
  const ready = useAuthReady();
  const hidden = useAppSelector((s) => s.feedUi.hiddenPollIds);
  // Wait until the saved session is restored, so the first page is personalised.
  const { data, isLoading, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching } = useGetFeedInfiniteQuery(undefined, {
    skip: !ready,
  });

  const polls = useMemo(() => {
    // The ranking can shift between pages, so the same poll may come back twice.
    const seen = new Set<number>();
    return (data?.pages ?? [])
      .flatMap((page) => page.polls)
      .filter((p) => !seen.has(p.id) && seen.add(p.id) && !hidden.includes(p.id))
      .map((p) => toPoll(p));
  }, [data, hidden]);

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetching) void fetchNextPage();
    }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetching, fetchNextPage]);

  if (!ready || isLoading) return [0, 1, 2].map((i) => <PollSkeleton key={i} />);
  if (isError && !polls.length)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, "Couldn't load the feed")}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!polls.length) return <Empty>No polls yet. <Link href="/create" className="font-medium text-indigo-600">Create the first one</Link>.</Empty>;

  return (
    <>
      {polls.map((p) => (
        <PollCard key={p.id} poll={p} />
      ))}
      <div ref={sentinel} />
      {isFetchingNextPage && <PollSkeleton />}
      {!hasNextPage && <p className="py-4 text-center text-xs text-gray-400">You&apos;re all caught up</p>}
    </>
  );
}

/** The signed-in user's saved (bookmarked) polls from the backend. */
export function SavedFeed() {
  const { ready, signedIn } = useSession();
  const { data, isLoading, isError, error, refetch } = useGetSavedPollsQuery(undefined, { skip: !signedIn });
  const polls = useMemo(() => (data ?? []).map((p) => toPoll(p)), [data]);

  if (!ready || (signedIn && isLoading)) return [0, 1].map((i) => <PollSkeleton key={i} />);
  if (!signedIn)
    return (
      <Empty>
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to see the polls you saved.
      </Empty>
    );
  if (isError)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, "Couldn't load your saved polls")}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!polls.length) return <Empty>You haven&apos;t saved any polls yet. Use the ⋮ menu on a poll to save it.</Empty>;
  return polls.map((p) => <PollCard key={p.id} poll={p} />);
}
