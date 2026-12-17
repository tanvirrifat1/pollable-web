"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/app/Avatar";
import { PollCard } from "@/components/feed/PollCard";
import { hueFor, toPoll } from "@/lib/poll-adapter";
import { errorMessage, useGetTopicsQuery, useSearchPeopleQuery, useSearchPollsInfiniteQuery } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";
import { topicEmoji } from "@/lib/topics";

const PEOPLE_PREVIEW = 5;

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-gray-200 px-6 py-8 text-center text-sm text-gray-500">{children}</p>;
}

export function SearchResults() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const topicParam = Number(params.get("topic")) || undefined;
  const [draft, setDraft] = useState(q);
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    // keep the input in sync when the URL changes (e.g. top bar search, back/forward)
    setLastQ(q);
    setDraft(q);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(draft.trim() ? `/search?q=${encodeURIComponent(draft.trim())}` : "/search");
  };

  return (
    <div className="space-y-6">
      <form role="search" onSubmit={submit}>
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search polls, topics, or people..."
          aria-label="Search"
          maxLength={100}
          autoFocus={!q && !topicParam}
          className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
      </form>

      {!q && !topicParam ? (
        <BrowseTopics />
      ) : (
        <>
          {q && <People q={q} />}
          <Polls key={`${q}|${topicParam}`} q={q} topic={topicParam} />
        </>
      )}
    </div>
  );
}

function BrowseTopics() {
  const { data: topics, isLoading, isError, refetch } = useGetTopicsQuery();
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-gray-900">Browse topics</h2>
      {isLoading ? (
        <div className="flex flex-wrap gap-2" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="h-8 w-24 animate-pulse rounded-full bg-gray-100" />)}
        </div>
      ) : isError ? (
        <p className="text-sm text-red-600">
          Couldn&apos;t load topics. <button type="button" onClick={() => refetch()} className="font-medium underline">Try again</button>
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(topics ?? []).map((t) => (
            <Link key={t.id} href={`/search?topic=${t.id}`} className="flex items-center gap-2 rounded-full bg-blue-50 py-1 pl-1 pr-3 text-xs text-gray-800 hover:bg-blue-100">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm shadow-sm">{topicEmoji(t.title)}</span>
              {t.title}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function People({ q }: { q: string }) {
  const { ready, signedIn } = useSession();
  const [expanded, setExpanded] = useState(false);
  const limit = expanded ? 30 : PEOPLE_PREVIEW;
  const { data, isFetching, isError } = useSearchPeopleQuery({ q, limit }, { skip: !ready || !signedIn });

  if (ready && !signedIn)
    return (
      <section>
        <h2 className="mb-2 text-sm font-semibold text-gray-900">People</h2>
        <Empty>
          <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to search for people.
        </Empty>
      </section>
    );
  if (isError || !data || (!data.users.length && !isFetching)) return null;
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-gray-900">People</h2>
      <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
        {data.users.map((u) => {
          const name = u.name?.trim() || u.username;
          return (
            <li key={u.id}>
              <Link href={`/profile/${encodeURIComponent(u.username)}`} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                <Avatar name={name} hue={hueFor(u.username)} src={u.image} size="sm" />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-gray-900">
                    {name}
                    {u.is_premium && <span className="rounded bg-amber-100 px-1 text-[9px] font-semibold text-amber-700">Premium</span>}
                  </span>
                  <span className="block truncate text-xs text-gray-500">@{u.username}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {data.total > data.users.length && (
        <button type="button" onClick={() => setExpanded(true)} disabled={isFetching} className="mt-2 text-xs font-medium text-indigo-600 hover:underline disabled:opacity-60">
          {isFetching ? "Loading…" : expanded ? `Showing ${data.users.length} of ${data.total}` : `Show more people (${data.total})`}
        </button>
      )}
    </section>
  );
}

function Polls({ q, topic }: { q: string; topic?: number }) {
  const { data, isLoading, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useSearchPollsInfiniteQuery({ q, topic });
  const polls = useMemo(() => {
    const seen = new Set<number>();
    return (data?.pages ?? []).flatMap((p) => p.polls).filter((p) => !seen.has(p.id) && !!seen.add(p.id)).map((p) => toPoll(p));
  }, [data]);
  const topicInfo = data?.pages[0]?.topic;

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && !isFetchingNextPage && void fetchNextPage(), { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const heading = topicInfo ? (
    <span className="flex items-center gap-2">
      <span aria-hidden>{topicEmoji(topicInfo.title)}</span>
      {topicInfo.title}
      {q && <span className="font-normal text-gray-500">· &ldquo;{q}&rdquo;</span>}
    </span>
  ) : (
    "Polls"
  );

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold text-gray-900">{heading}</h2>
      {isLoading ? (
        <div className="space-y-4" aria-busy="true">
          {[0, 1].map((i) => <div key={i} className="h-48 animate-pulse rounded-xl border border-gray-100 bg-white" />)}
        </div>
      ) : isError ? (
        <Empty>
          <span className="text-red-600">{errorMessage(error, "Search failed")}</span>{" "}
          <button type="button" onClick={() => refetch()} className="font-medium text-gray-700 underline">Try again</button>
        </Empty>
      ) : polls.length ? (
        <>
          {polls.map((p) => <PollCard key={p.id} poll={p} />)}
          <div ref={sentinel} aria-hidden>
            {isFetchingNextPage && <p className="py-3 text-center text-xs text-gray-400">Loading more…</p>}
          </div>
        </>
      ) : (
        <Empty>{q ? <>No polls match &ldquo;{q}&rdquo;.</> : "No polls in this topic yet."}</Empty>
      )}
    </section>
  );
}
