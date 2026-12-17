"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import type { ApiBlockedUser } from "@/lib/api/types";
import { hueFor } from "@/lib/poll-adapter";
import { errorMessage, useGetBlockedUsersInfiniteQuery, useUnblockUserMutation } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

export function BlockedUsersList() {
  const { ready, signedIn } = useSession();
  const { data, isLoading, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useGetBlockedUsersInfiniteQuery(undefined, { skip: !signedIn });
  const blocks = useMemo(() => (data?.pages ?? []).flatMap((p) => p.blocks), [data]);

  if (ready && !signedIn)
    return (
      <p className="mt-8 text-sm text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to see the people you blocked.
      </p>
    );
  if (!ready || isLoading)
    return (
      <ul className="mt-4 space-y-3" aria-hidden>
        {[0, 1].map((i) => (
          <li key={i} className="flex animate-pulse items-center gap-3 py-2">
            <span className="h-8 w-8 rounded-full bg-gray-200" />
            <span className="h-3 w-32 rounded bg-gray-200" />
          </li>
        ))}
      </ul>
    );
  if (isError)
    return (
      <div className="mt-8 text-sm">
        <p className="text-red-600">{errorMessage(error, "Couldn't load blocked users")}</p>
        <button type="button" onClick={() => refetch()} className="mt-2 text-xs font-medium text-indigo-600 hover:underline">Try again</button>
      </div>
    );
  if (!blocks.length) return <p className="mt-8 text-sm text-gray-500">You haven&apos;t blocked anyone.</p>;

  return (
    <>
      <ul className="mt-4 space-y-1">
        {blocks.map((b) => (
          <BlockedRow key={b.id} block={b} />
        ))}
      </ul>
      {hasNextPage && (
        <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="mt-3 text-xs font-medium text-indigo-600 hover:underline disabled:opacity-50">
          {isFetchingNextPage ? "Loading…" : "Show more"}
        </button>
      )}
    </>
  );
}

function BlockedRow({ block }: { block: ApiBlockedUser }) {
  const [unblock, { isLoading }] = useUnblockUserMutation();
  const [error, setError] = useState<string | null>(null);
  const u = block.blocked_user_data;
  const name = u.name || u.username;
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <Avatar name={name} hue={hueFor(u.username)} src={u.full_image ?? u.image} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
          <p className="truncate text-xs text-gray-500">@{u.username}</p>
        </div>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => {
            setError(null);
            unblock(block.blocked_user)
              .unwrap()
              .catch((e) => setError(errorMessage(e)));
          }}
          className="rounded-full bg-indigo-50 px-4 py-1.5 text-xs font-medium text-indigo-500 hover:bg-indigo-100 disabled:opacity-50"
        >
          {isLoading ? "Unblocking…" : "Unblock"}
        </button>
      </div>
      {error && <p role="alert" className="mt-1 text-right text-[11px] text-red-600">{error}</p>}
    </li>
  );
}
