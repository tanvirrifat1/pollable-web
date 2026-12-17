"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { ApiActivity } from "@/lib/api/types";
import { timeAgo } from "@/lib/poll-adapter";
import { errorMessage, useDeleteActivityMutation, useGetMyActivitiesInfiniteQuery } from "@/lib/store/api";
import { Empty, RowsSkeleton } from "./ConnectionList";

/** SVG path(s) per activity type. */
const ICONS: Record<ApiActivity["type"], string> = {
  poll_vote: "m5 12 5 5 9-10",
  poll_comment: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z",
  poll_react: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  poll_report: "M5 21V4h11l-2 4 2 4H5",
  message_request: "M4 5h16v11H8l-4 4V5Z",
  message: "M4 5h16v11H8l-4 4V5Z",
  follow: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M19 8v6M16 11h6",
  mention: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1",
};

/** Where an activity leads: its poll, the person followed, or the chat. */
function hrefFor(a: ApiActivity): string | null {
  if (a.poll_info) return `/poll/${a.poll_info.id}`;
  if (a.type === "follow" && a.receiver_data) return `/profile/${a.receiver_data.username}`;
  if (a.type === "message" || a.type === "message_request") return `/messages?user=${a.receiver}`;
  return null;
}

/** My recent activity (the app's "Recent Activity"), newest first; each entry can be removed. */
export function ActivityList() {
  const { data, isLoading, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useGetMyActivitiesInfiniteQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const items = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && !isFetchingNextPage && void fetchNextPage(), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) return <RowsSkeleton />;
  if (isError)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, "Couldn't load your activity")}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!items.length) return <Empty>No activity yet. Your votes, comments, reactions and follows show up here.</Empty>;

  return (
    <div className="rounded-xl border border-gray-100 bg-white">
      <ul className="divide-y divide-gray-100">
        {items.map((a) => <ActivityRow key={a.id} activity={a} />)}
      </ul>
      <div ref={sentinel} />
      {isFetchingNextPage && <p className="py-3 text-center text-xs text-gray-400">Loading more…</p>}
    </div>
  );
}

function ActivityRow({ activity: a }: { activity: ApiActivity }) {
  const [remove, { isLoading }] = useDeleteActivityMutation();
  const [failed, setFailed] = useState(false);
  const href = hrefFor(a);

  const body = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={ICONS[a.type] ?? ICONS.poll_vote} />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-xs text-gray-800">{a.content}</span>
        <span className="mt-0.5 block text-[11px] text-gray-500">{timeAgo(a.created_at)}</span>
      </span>
      {a.poll_info?.image && (
        // eslint-disable-next-line @next/next/no-img-element -- small server thumbnail
        <img src={a.poll_info.image} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
      )}
    </>
  );

  return (
    <li className="flex items-center gap-2 px-3 py-2.5">
      {href ? (
        <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 rounded-md hover:opacity-80">{body}</Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
      )}
      {failed && <span role="alert" className="text-[11px] text-red-600">Couldn&apos;t remove</span>}
      <button
        type="button"
        onClick={async () => {
          setFailed(false);
          try {
            await remove(a.id).unwrap();
          } catch {
            setFailed(true);
          }
        }}
        disabled={isLoading}
        aria-label="Remove from activity"
        title="Remove from activity"
        className="shrink-0 rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-500 disabled:opacity-50"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </li>
  );
}
