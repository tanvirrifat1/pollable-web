"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { PollCard } from "@/components/feed/PollCard";
import { hueFor, toPoll } from "@/lib/poll-adapter";
import { errorMessage, useGetMyPollsQuery } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";
import { ActivityList } from "./ActivityList";
import { Connections, Empty } from "./ConnectionList";

const TABS = ["Polls", "Followers", "Following", "Activity"] as const;
type Tab = (typeof TABS)[number];

/** The signed-in user's own profile, loaded from the backend. */
export function MyProfileView() {
  const { ready, signedIn, me } = useSession();
  const [tab, setTab] = useState<Tab>("Polls");

  if (ready && !signedIn)
    return (
      <Empty>
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to see your profile.
      </Empty>
    );
  if (!me) return <div className="h-48 animate-pulse rounded-2xl border border-gray-100 bg-white" aria-label="Loading profile" />;

  const name = me.name || me.username;
  const stats: { label: Exclude<Tab, "Activity">; value: number }[] = [
    { label: "Polls", value: me.poll_count },
    { label: "Followers", value: me.follower_count },
    { label: "Following", value: me.following_count },
  ];

  return (
    <>
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <Avatar name={name} hue={hueFor(me.username)} src={me.full_image ?? me.image} size="lg" className="h-20 w-20" />
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-center justify-center gap-2 text-lg font-bold text-gray-900 sm:justify-start">
              <span className="break-all">{name}</span>
              {me.is_premium && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Premium</span>}
              {me.is_private && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">Private</span>}
            </h1>
            <p className="break-all text-xs text-gray-500">@{me.username}</p>
            {me.biodata ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-xs text-gray-700">{me.biodata}</p>
            ) : (
              <p className="mt-3 text-xs text-gray-400">No bio yet.</p>
            )}
          </div>
          <Link href="/settings/profile" className="rounded-md border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50">
            Edit Profile
          </Link>
        </div>
        <dl className="mt-6 grid grid-cols-3 divide-x divide-gray-200 text-center">
          {stats.map((s) => (
            <button key={s.label} type="button" onClick={() => setTab(s.label)} className="rounded hover:bg-gray-50">
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-xl font-bold text-gray-900">{s.value.toLocaleString("en-US")}</dd>
              <dd className="text-[11px] text-gray-500" aria-hidden>{s.label}</dd>
            </button>
          ))}
        </dl>
      </section>

      <div role="tablist" className="mt-6 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full px-3 py-1 text-xs transition ${tab === t ? "brand-gradient text-white" : "text-gray-800 hover:bg-gray-100"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-4">
        {tab === "Polls" ? <MyPolls /> : tab === "Activity" ? <ActivityList /> : <Connections kind={tab === "Followers" ? "followers" : "following"} />}
      </div>
    </>
  );
}

function MyPolls() {
  const { data, isLoading, isError, error, refetch } = useGetMyPollsQuery();
  const polls = useMemo(() => (data ?? []).map((p) => toPoll(p)), [data]);
  if (isLoading) return <div className="h-40 animate-pulse rounded-xl border border-gray-100 bg-white" />;
  if (isError)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, "Couldn't load your polls")}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!polls.length)
    return (
      <Empty>
        You haven&apos;t created any polls yet. <Link href="/create" className="font-medium text-indigo-600">Create one</Link>.
      </Empty>
    );
  return (
    <div className="space-y-4">
      {polls.map((p) => (
        <PollCard key={p.id} poll={p} />
      ))}
    </div>
  );
}
