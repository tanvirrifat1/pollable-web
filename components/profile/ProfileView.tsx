"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/app/Avatar";
import { PollCard } from "@/components/feed/PollCard";
import type { ApiPublicProfile } from "@/lib/api/types";
import { hueFor, toPoll } from "@/lib/poll-adapter";
import { errorMessage, useFollowUserMutation, useGetUserPollsQuery, useGetUserProfileQuery, useUnfollowUserMutation } from "@/lib/store/api";
import { useRequireAuth, useSession } from "@/lib/store/session";
import { Connections, Empty } from "./ConnectionList";

const TABS = ["Polls", "Followers", "Following"] as const;
type Tab = (typeof TABS)[number];

/** Someone else's profile, loaded from the backend by username. */
export function ProfileView({ username }: { username: string }) {
  const { ready, signedIn } = useSession();
  const router = useRouter();
  // Wait for the saved session so the first request already says whether I follow them.
  const { data: profile, isLoading, isUninitialized, isError, error, refetch } = useGetUserProfileQuery(username, { skip: !ready });

  // Your own profile lives at /my-profile.
  const isMe = !!profile?.is_me;
  useEffect(() => {
    if (isMe) router.replace("/my-profile");
  }, [isMe, router]);

  if (isUninitialized || isLoading || isMe) return <div className="h-48 animate-pulse rounded-2xl border border-gray-100 bg-white" aria-label="Loading profile" />;
  if (isError)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, "Couldn't load this profile")}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!profile)
    return (
      <Empty>
        <p className="font-medium text-gray-800">This account doesn&apos;t exist</p>
        <p className="mt-1">@{username} may have changed their username or deleted their account.</p>
        <Link href="/" className="mt-3 inline-block font-medium text-indigo-600">Go home</Link>
      </Empty>
    );
  return <Profile profile={profile} signedIn={signedIn} />;
}

function Profile({ profile, signedIn }: { profile: ApiPublicProfile; signedIn: boolean }) {
  const [tab, setTab] = useState<Tab>("Polls");
  const name = profile.name || profile.username;
  // poll_count includes polls I can't see (private, anonymous); once the list loads, count what it shows.
  const { data: visiblePolls } = useGetUserPollsQuery(profile.id, { skip: !signedIn || !profile.can_view_content });
  const stats: { label: Tab; value: number }[] = [
    { label: "Polls", value: visiblePolls?.length ?? profile.poll_count },
    { label: "Followers", value: profile.follower_count },
    { label: "Following", value: profile.following_count },
  ];

  return (
    <>
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <Avatar name={name} hue={hueFor(profile.username)} src={profile.full_image ?? profile.image} size="lg" className="h-20 w-20" />
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-center justify-center gap-2 text-lg font-bold text-gray-900 sm:justify-start">
              <span className="break-all">{name}</span>
              {profile.is_premium && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Premium</span>}
              {profile.is_private && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">Private</span>}
            </h1>
            <p className="flex flex-wrap items-center justify-center gap-2 text-xs text-gray-500 sm:justify-start">
              <span className="break-all">@{profile.username}</span>
              {profile.is_followed_by_user && <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600">Follows you</span>}
            </p>
            {profile.biodata ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-xs text-gray-700">{profile.biodata}</p>
            ) : (
              <p className="mt-3 text-xs text-gray-400">No bio yet.</p>
            )}
          </div>
          <div className="flex flex-col items-center gap-1 sm:items-end">
            <div className="flex gap-2">
              <FollowButton profile={profile} />
              <Link
                href={signedIn ? `/messages?user=${profile.id}` : "/login"}
                className="rounded-md border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
              >
                Message
              </Link>
            </div>
          </div>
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

      {!profile.can_view_content ? (
        <div className="mt-6 rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center">
          <svg className="mx-auto h-8 w-8 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <p className="mt-3 text-sm font-semibold text-gray-900">This account is private</p>
          <p className="mt-1 text-xs text-gray-500">
            {profile.follow_request_sent ? "Your follow request is pending." : `Follow ${name} to see their polls and connections.`}
          </p>
        </div>
      ) : (
        <>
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
            {!signedIn ? (
              <Empty>
                <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to see{" "}
                {tab === "Polls" ? `${name}'s polls` : tab === "Followers" ? `who follows ${name}` : `who ${name} follows`}.
              </Empty>
            ) : tab === "Polls" ? (
              <UserPolls userId={profile.id} name={name} />
            ) : (
              <Connections
                key={tab}
                kind={tab === "Followers" ? "followers" : "following"}
                userId={profile.id}
                emptyText={tab === "Followers" ? `${name} has no followers yet.` : `${name} isn't following anyone yet.`}
              />
            )}
          </div>
        </>
      )}
    </>
  );
}

function FollowButton({ profile }: { profile: ApiPublicProfile }) {
  const requireAuth = useRequireAuth();
  const [follow, { isLoading: following }] = useFollowUserMutation();
  const [unfollow, { isLoading: unfollowing }] = useUnfollowUserMutation();
  const [error, setError] = useState<string | null>(null);
  const busy = following || unfollowing;
  const name = profile.name || profile.username;
  const active = profile.is_following || profile.follow_request_sent;

  const toggle = async () => {
    if (!requireAuth()) return;
    if (profile.is_following && !window.confirm(`Unfollow ${name}?`)) return;
    setError(null);
    try {
      // Unfollow also cancels a pending request.
      if (active) await unfollow(profile.id).unwrap();
      else await follow(profile.id).unwrap();
    } catch (e) {
      setError(errorMessage(e as Parameters<typeof errorMessage>[0]));
    }
  };

  const label = profile.follow_request_sent ? "Requested" : profile.is_following ? "Following" : profile.is_followed_by_user ? "Follow back" : "Follow";
  return (
    <span className="flex flex-col items-center gap-1 sm:items-end">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={profile.is_following}
        title={profile.follow_request_sent ? "Cancel follow request" : profile.is_following ? `Unfollow ${name}` : undefined}
        className={`rounded-md px-8 py-2 text-xs font-semibold transition disabled:opacity-60 ${
          active ? "border border-gray-200 bg-white text-gray-800 hover:bg-gray-50" : "brand-gradient text-white shadow-sm hover:opacity-95"
        }`}
      >
        {busy ? "…" : label}
      </button>
      {error && <span role="alert" className="text-[11px] text-red-600">{error}</span>}
    </span>
  );
}

function UserPolls({ userId, name }: { userId: number; name: string }) {
  const { data, isLoading, isError, error, refetch } = useGetUserPollsQuery(userId);
  const polls = useMemo(() => (data ?? []).map((p) => toPoll(p)), [data]);
  if (isLoading) return <div className="h-40 animate-pulse rounded-xl border border-gray-100 bg-white" />;
  if (isError)
    return (
      <Empty>
        <p className="text-red-600">{errorMessage(error, "Couldn't load polls")}</p>
        <button type="button" onClick={() => refetch()} className="mt-3 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
          Try again
        </button>
      </Empty>
    );
  if (!polls.length) return <Empty>{name} hasn&apos;t posted any polls yet.</Empty>;
  return (
    <div className="space-y-4">
      {polls.map((p) => (
        <PollCard key={p.id} poll={p} />
      ))}
    </div>
  );
}
