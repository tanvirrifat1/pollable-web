"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import type { ApiConnection } from "@/lib/api/types";
import { hueFor } from "@/lib/poll-adapter";
import { errorMessage, useFollowUserMutation, useGetConnectionsInfiniteQuery, useUnfollowUserMutation } from "@/lib/store/api";
import { useRequireAuth, useSession } from "@/lib/store/session";

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">{children}</div>;
}

export function RowsSkeleton() {
  return (
    <ul className="space-y-2" aria-hidden>
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex animate-pulse items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
          <span className="h-8 w-8 rounded-full bg-gray-200" />
          <span className="space-y-1.5">
            <span className="block h-3 w-28 rounded bg-gray-200" />
            <span className="block h-2.5 w-20 rounded bg-gray-100" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Followers / following of me, or of another user when `userId` is given. */
export function Connections({ kind, userId, emptyText }: { kind: "followers" | "following"; userId?: number; emptyText?: string }) {
  const { data, isLoading, isError, error, refetch, hasNextPage, fetchNextPage, isFetching } = useGetConnectionsInfiniteQuery({ kind, userId });
  const users = useMemo(() => {
    const seen = new Set<number>();
    return (data?.pages ?? []).flatMap((p) => p.users).filter((u) => !seen.has(u.id) && !!seen.add(u.id));
  }, [data]);

  const sentinel = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && !isFetching && void fetchNextPage(), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetching, fetchNextPage]);

  if (isLoading) return <RowsSkeleton />;
  if (isError)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, `Couldn't load ${userId ? "" : "your "}${kind}`)}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!users.length) return <Empty>{emptyText ?? (kind === "followers" ? "No followers yet." : "You aren't following anyone yet.")}</Empty>;
  return (
    <ul className="space-y-2">
      {users.map((u) => (
        <ConnectionRow key={u.id} user={u} kind={kind} mine={!userId} />
      ))}
      <li ref={sentinel} aria-hidden />
    </ul>
  );
}

/** `mine`: a row in my own lists ("Follow back", "Unfollow"); otherwise plain Follow/Following. */
function ConnectionRow({ user, kind, mine }: { user: ApiConnection; kind: "followers" | "following"; mine: boolean }) {
  const { me } = useSession();
  const requireAuth = useRequireAuth();
  const [follow, { isLoading: following }] = useFollowUserMutation();
  const [unfollow, { isLoading: unfollowing }] = useUnfollowUserMutation();
  const [error, setError] = useState<string | null>(null);
  const iFollow = kind === "followers" ? !!user.is_following_back : !!user.is_followed_by_me;
  const busy = following || unfollowing;
  const name = user.name || user.username;

  const toggle = async () => {
    if (!requireAuth()) return;
    setError(null);
    try {
      if (iFollow || user.follow_request_sent) await unfollow(user.id).unwrap();
      else await follow(user.id).unwrap();
    } catch (e) {
      setError(errorMessage(e as Parameters<typeof errorMessage>[0]));
    }
  };

  const label = user.follow_request_sent
    ? "Requested"
    : iFollow
      ? mine && kind === "following" ? "Unfollow" : "Following"
      : mine && kind === "followers" ? "Follow back" : "Follow";
  const isMe = me?.id === user.id;
  return (
    <li className="rounded-xl border border-gray-100 bg-white p-3">
      <div className="flex items-center gap-3">
        <Link href={`/profile/${encodeURIComponent(user.username)}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={name} hue={hueFor(user.username)} src={user.image} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-gray-900 hover:underline">{name}</span>
            <span className="block truncate text-xs text-gray-500">@{user.username}</span>
          </span>
        </Link>
        {!isMe && (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            aria-pressed={iFollow}
            className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition disabled:opacity-60 ${
              iFollow || user.follow_request_sent ? "border border-gray-200 bg-white text-gray-800 hover:bg-gray-50" : "brand-gradient text-white shadow-sm hover:opacity-95"
            }`}
          >
            {busy ? "…" : label}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-1 text-right text-[11px] text-red-600">{error}</p>}
    </li>
  );
}
