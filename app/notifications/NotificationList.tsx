"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/app/Avatar";
import { timeAgo } from "@/lib/poll-adapter";
import { toNotificationView, useLiveNotifications, type NotificationView } from "@/lib/notifications";
import {
  errorMessage,
  useAcceptFollowRequestMutation,
  useDeleteNotificationMutation,
  useFollowUserMutation,
  useGetNotificationsInfiniteQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

const FILTERS = ["All Notifications", "Unread"] as const;
type Filter = (typeof FILTERS)[number];

function Quote({ children }: { children: ReactNode }) {
  return <p className="mt-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-700">{children}</p>;
}

function SystemIcon() {
  return (
    <span className="brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white">
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
      </svg>
    </span>
  );
}

/** Small action buttons inside a notification; they must not open the notification itself. */
function ActionButton({ done, doneLabel, label, onRun }: { done: boolean; doneLabel: string; label: string; onRun: () => Promise<string | null> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (done || busy) return;
    setBusy(true);
    setError(await onRun());
    setBusy(false);
  };
  return (
    <span className="mt-2 flex items-center gap-2">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className={`rounded px-2.5 py-1 text-[11px] font-semibold disabled:opacity-60 ${done ? "border border-gray-200 text-gray-700" : "brand-gradient text-white"}`}
      >
        {busy ? "…" : done ? doneLabel : label}
      </button>
      {error && <span role="alert" className="text-[11px] text-red-600">{error}</span>}
    </span>
  );
}

function FollowBack({ userId }: { userId: number }) {
  const [follow] = useFollowUserMutation();
  const [done, setDone] = useState(false);
  return (
    <ActionButton
      done={done}
      label="Follow Back"
      doneLabel="Following"
      onRun={async () => {
        try {
          const res = await follow(userId).unwrap();
          setDone(true);
          return res.pending ? "Follow request sent" : null;
        } catch (e) {
          const msg = errorMessage(e as Parameters<typeof errorMessage>[0]);
          // Already following (or requested) counts as done.
          if (/already/i.test(msg)) return setDone(true), null;
          return msg;
        }
      }}
    />
  );
}

function AcceptRequest({ relationshipId }: { relationshipId: number }) {
  const [accept] = useAcceptFollowRequestMutation();
  const [done, setDone] = useState(false);
  return (
    <ActionButton
      done={done}
      label="Accept"
      doneLabel="Accepted"
      onRun={async () => {
        try {
          await accept(relationshipId).unwrap();
          setDone(true);
          return null;
        } catch (e) {
          const status = (e as { status?: number }).status;
          return status === 404 ? "This request is no longer pending" : errorMessage(e as Parameters<typeof errorMessage>[0]);
        }
      }}
    />
  );
}

function Row({ n, onOpen, onDelete }: { n: NotificationView; onOpen: () => void; onDelete: () => void }) {
  return (
    <div
      role={n.href ? "link" : undefined}
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`group relative flex gap-3 rounded-xl border bg-white p-3 pr-16 transition hover:bg-gray-50/60 ${n.href ? "cursor-pointer" : ""} ${
        n.unread ? "border-blue-400" : "border-gray-200"
      }`}
    >
      {n.actor ? <Avatar name={n.actor.name} hue={n.actor.avatarHue} src={n.actor.avatarUrl} size="sm" /> : <SystemIcon />}
      <div className="min-w-0 flex-1">
        <p className={`text-sm ${n.unread ? "font-medium text-gray-900" : "text-gray-700"}`}>{n.title}</p>
        {n.pollTitle && <p className="mt-0.5 truncate text-xs text-gray-600">&ldquo;{n.pollTitle}&rdquo;</p>}
        {n.detail && (n.pollTitle ? <Quote>{n.detail}</Quote> : <p className="mt-0.5 text-xs text-gray-500">{n.detail}</p>)}
        {n.type === "follow" && n.actor && !n.alreadyFollowing && <FollowBack userId={n.actor.userId} />}
        {n.type === "follow_request" && n.relationshipId && <AcceptRequest relationshipId={n.relationshipId} />}
        <p className="mt-1.5 text-[11px] text-gray-500">{timeAgo(n.createdAt)}</p>
      </div>
      {n.unread && <span className="absolute right-3 top-4 h-2 w-2 rounded-full bg-blue-500" aria-label="Unread" />}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label="Delete notification"
        className="absolute right-7 top-2.5 rounded p-1 text-gray-400 opacity-0 hover:bg-gray-100 hover:text-red-500 focus:opacity-100 group-hover:opacity-100"
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
        </svg>
      </button>
    </div>
  );
}

export function NotificationList() {
  const { ready, signedIn } = useSession();
  if (ready && !signedIn)
    return (
      <p className="py-16 text-center text-sm text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to see your notifications.
      </p>
    );
  if (!ready) return <ListSkeleton />;
  return <Notifications />;
}

function ListSkeleton() {
  return (
    <ul className="space-y-2.5" aria-busy="true">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex animate-pulse gap-3 rounded-xl border border-gray-100 bg-white p-3">
          <span className="h-8 w-8 rounded-full bg-gray-200" />
          <span className="flex-1 space-y-2"><span className="block h-3 w-2/3 rounded bg-gray-200" /><span className="block h-2.5 w-1/3 rounded bg-gray-100" /></span>
        </li>
      ))}
    </ul>
  );
}

function Notifications() {
  useLiveNotifications();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("All Notifications");
  const unreadOnly = filter === "Unread";
  const { data, isLoading, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useGetNotificationsInfiniteQuery({ unread: unreadOnly });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();
  const [remove] = useDeleteNotificationMutation();
  const [actionError, setActionError] = useState<string>();

  const items = useMemo(() => {
    const seen = new Set<number>();
    return (data?.pages ?? []).flatMap((p) => p.items).filter((n) => !seen.has(n.id) && !!seen.add(n.id)).map(toNotificationView);
  }, [data]);
  const anyUnread = items.some((n) => n.unread);

  const sentinel = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && !isFetchingNextPage && void fetchNextPage(), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const open = (n: NotificationView) => {
    if (n.unread) markRead(n.id);
    if (n.href) router.push(n.href);
  };

  const fail = (e: unknown, fallback: string) => setActionError(errorMessage(e as Parameters<typeof errorMessage>[0], fallback));

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${filter === f ? "border-gray-300 bg-white text-gray-900 shadow-sm" : "border-transparent text-gray-500 hover:text-gray-800"}`}
          >
            {f}
          </button>
        ))}
        {anyUnread && (
          <button
            type="button"
            onClick={() => markAllRead().unwrap().catch((e) => fail(e, "Couldn't mark them as read"))}
            disabled={markingAll}
            className="ml-auto text-xs font-medium text-indigo-600 hover:underline disabled:opacity-60"
          >
            Mark all as read
          </button>
        )}
      </div>

      {actionError && (
        <p role="alert" className="mb-3 flex justify-between rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">
          {actionError}
          <button type="button" onClick={() => setActionError(undefined)} aria-label="Dismiss" className="font-semibold">×</button>
        </p>
      )}

      {isLoading ? (
        <ListSkeleton />
      ) : isError ? (
        <div className="py-16 text-center text-sm">
          <p className="text-red-600">{errorMessage(error, "Couldn't load notifications")}</p>
          <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="py-16 text-center text-sm text-gray-500">{unreadOnly ? "You're all caught up." : "No notifications yet."}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((n) => (
            <li key={n.id}>
              <Row n={n} onOpen={() => open(n)} onDelete={() => remove(n.id).unwrap().catch((e) => fail(e, "Couldn't delete the notification"))} />
            </li>
          ))}
          <li ref={sentinel} aria-hidden>
            {isFetchingNextPage && <p className="py-3 text-center text-xs text-gray-400">Loading more…</p>}
          </li>
        </ul>
      )}
    </div>
  );
}
