"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import type { Poll } from "@/lib/types";
import { pollTotals } from "@/lib/poll-adapter";
import { errorMessage, useSharePollMutation, useToggleReactMutation, useVoteMutation } from "@/lib/store/api";
import { useRequireAuth } from "@/lib/store/session";
import { CommentsSection } from "./CommentsSection";
import { DemographicsDialog } from "./DemographicsDialog";
import { PollMenu } from "./PollMenu";
import { ShareMenu } from "./ShareMenu";

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

const VISIBILITY_LABEL = { following: "Followers only", link: "Link only", me: "Only me" } as const;

/** Author link for a poll; null for anonymous polls. */
const authorHref = (poll: Poll) =>
  poll.author.anonymous || !poll.remote ? null : poll.remote.isMine ? "/my-profile" : `/profile/${encodeURIComponent(poll.author.username)}`;

function MaybeLink({ href, children, ...rest }: { href: string | null; children: ReactNode; className?: string; "aria-label"?: string }) {
  return href ? <Link href={href} {...rest}>{children}</Link> : <span className={rest.className}>{children}</span>;
}

const Icon = {
  heart: (filled: boolean) => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  ),
  comment: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-6.2A8 8 0 1 1 21 12Z" />
    </svg>
  ),
  chart: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  ),
  share: (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  ),
};

export function PollCard({ poll, defaultShowComments = false }: { poll: Poll; defaultShowComments?: boolean }) {
  const remote = poll.remote;
  const [sendVote] = useVoteMutation();
  const [sendReact] = useToggleReactMutation();
  const [sendShare] = useSharePollMutation();
  const requireAuth = useRequireAuth();
  const [error, setError] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [showDemographics, setShowDemographics] = useState(false);

  const voted = poll.myVote;
  const liked = !!remote?.liked;
  const likeCount = poll.likes;
  const commentCount = poll.comments;
  const { options, total } = pollTotals(poll, voted);
  const isMine = !!remote?.isMine;
  const commentsAllowed = poll.allowComments !== false;
  const href = authorHref(poll);

  const fail = (e: unknown) => {
    setError(errorMessage(e as Parameters<typeof errorMessage>[0]));
    setTimeout(() => setError(null), 3000);
  };
  const vote = (id: string) => {
    if (!remote || !requireAuth()) return;
    sendVote({ pollId: remote.id, optionId: Number(id) }).unwrap().catch(fail);
  };
  const toggleLike = () => {
    if (!remote || !requireAuth()) return;
    sendReact(remote.id).unwrap().catch(fail);
  };

  return (
    <article
      id={`poll-${poll.id}`}
      className={`rounded-xl border p-4 ${
        poll.pollOfTheDay ? "border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-purple-50/60 to-fuchsia-100/60" : "border-gray-100 bg-white"
      }`}
    >
      <header className="flex items-start gap-3">
        <MaybeLink href={href} aria-label={`${poll.author.name}'s profile`}>
          <Avatar name={poll.author.name} hue={poll.author.avatarHue} src={poll.author.avatarUrl} size="sm" />
        </MaybeLink>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-700">
            <MaybeLink href={href} className="font-semibold text-gray-900 hover:underline">
              {poll.author.name}
            </MaybeLink>
            {poll.tags?.length ? (
              <span className="text-xs">
                {" "}with{" "}
                {poll.tags.map((t, i) => (
                  <span key={t} className="font-medium text-indigo-600">{i > 0 && ", "}@{t}</span>
                ))}
              </span>
            ) : null}
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-gray-500">
            {poll.pollOfTheDay ? (
              <span className="flex items-center gap-1 text-amber-600">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Poll of the Day
              </span>
            ) : (
              <span>{poll.postedAgo}</span>
            )}
            {poll.visibility && poll.visibility !== "everyone" && <span>· {VISIBILITY_LABEL[poll.visibility]}</span>}
            {poll.duration && poll.duration !== "No end date" && <span>· Ends in {poll.duration}</span>}
            {remote?.ended && <span>· Ended</span>}
          </p>
        </div>
        <PollMenu poll={poll} isMine={isMine} />
      </header>

      <h3 className="mt-3 break-words text-sm font-semibold text-gray-900">
        <Link href={`/poll/${poll.id}`} className="hover:text-indigo-700">{poll.question}</Link>
      </h3>
      {poll.topics?.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {poll.topics.map((t) => (
            <li key={t}>
              <Link href={`/search?q=${encodeURIComponent(t)}`} className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-100">
                {t}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {poll.kind === "image" ? (
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => vote(o.id)}
              disabled={!!voted}
              aria-pressed={voted === o.id}
              aria-label={voted ? `${o.label}: ${pct(o.votes, total)}%` : `Vote for ${o.label}`}
              className={`relative aspect-square overflow-hidden rounded-lg text-left ring-indigo-500 transition enabled:hover:brightness-110 ${voted === o.id ? "ring-3" : ""}`}
              style={o.imageUrl ? undefined : { background: `linear-gradient(160deg, hsl(${o.hue ?? 220} 45% 70%), hsl(${o.hue ?? 220} 35% 35%))` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- user-provided image */}
              {o.imageUrl && <img src={o.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              {voted && <span className="absolute inset-0 bg-black/20" />}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-8 text-[11px] font-medium text-white">
                {o.label}
                {voted && <span className="float-right font-semibold">{pct(o.votes, total)}%</span>}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          {poll.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- user-provided image
            <img src={poll.imageUrl} alt="" className="mt-3 aspect-video w-full rounded-lg object-cover" />
          ) : (
            poll.coverHue !== undefined && (
              // TODO: replace gradient placeholder with the poll's cover image
              <div className="mt-3 aspect-video rounded-lg" style={{ background: `linear-gradient(135deg, hsl(${poll.coverHue} 40% 20%), hsl(${poll.coverHue + 60} 50% 35%))` }} />
            )
          )}
          <div className="mt-3 space-y-2">
            {options.map((o) => {
              const p = pct(o.votes, total);
              const mine = voted === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => vote(o.id)}
                  disabled={!!voted}
                  aria-pressed={mine}
                  className={`relative block w-full overflow-hidden rounded-lg border px-3 py-2.5 text-left text-xs text-gray-800 transition enabled:hover:border-indigo-300 ${
                    mine ? "border-indigo-200" : "border-gray-100"
                  } ${voted ? "bg-white" : "bg-gray-50"}`}
                >
                  {voted && (
                    <span
                      aria-hidden
                      className={`absolute inset-y-0 left-0 transition-[width] duration-500 ${mine ? "bg-gradient-to-r from-blue-300/80 to-purple-300/80" : "bg-blue-50"}`}
                      style={{ width: `${Math.max(p, 2)}%` }}
                    />
                  )}
                  <span className="relative flex items-center justify-between gap-3">
                    <span className={`break-words ${mine ? "font-semibold text-gray-900" : "font-medium"}`}>{o.label}</span>
                    {voted && (
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-[11px] text-gray-500 sm:inline">{plural(o.votes, "vote")}</span>
                        <span className="w-8 text-right font-semibold text-gray-900">{p}%</span>
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <p className="mt-2 text-[11px] text-gray-500">{voted ? plural(total, "vote") : "Vote to see results"}</p>
      {error && <p role="alert" className="mt-1 text-[11px] text-red-600">{error}</p>}

      <footer className="mt-3 flex items-center justify-between gap-2 text-xs text-gray-600">
        <button type="button" onClick={toggleLike} aria-pressed={liked} aria-label={liked ? "Unlike" : "Like"} className={`flex items-center gap-1.5 ${liked ? "text-pink-600" : "hover:text-gray-900"}`}>
          {Icon.heart(liked)}
          {likeCount}
        </button>
        {commentsAllowed ? (
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-expanded={showComments}
            className={`flex items-center gap-1.5 ${showComments ? "text-indigo-600" : "hover:text-gray-900"}`}
          >
            {Icon.comment}
            {commentCount}
            <span className="hidden sm:inline">{commentCount === 1 ? "comment" : "comments"}</span>
          </button>
        ) : (
          <span className="flex items-center gap-1.5 text-gray-400" title="The author turned off comments">
            {Icon.comment}
            <span className="hidden sm:inline">Comments off</span>
          </span>
        )}
        <button type="button" onClick={() => setShowDemographics(true)} className="flex items-center gap-1.5 hover:text-gray-900">
          {Icon.chart}
          <span className="hidden sm:inline">Demographics</span>
        </button>
        <ShareMenu pollId={poll.id} question={poll.question} icon={Icon.share} onShared={remote ? () => void sendShare(remote.id) : undefined} />
      </footer>

      {showComments && commentsAllowed && remote && <CommentsSection pollId={remote.id} />}
      <DemographicsDialog poll={poll} open={showDemographics} onClose={() => setShowDemographics(false)} hasVoted={!!voted} />
    </article>
  );
}
