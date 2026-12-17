"use client";

import Link from "next/link";
import { formatVotes } from "@/lib/types";
import { useGetPollOfTheDayQuery, useGetTrendingQuery } from "@/lib/store/api";
import { useAuthReady } from "@/lib/store/session";

export function RightRail() {
  const ready = useAuthReady();
  const { data: potd } = useGetPollOfTheDayQuery(undefined, { skip: !ready });
  const { data: trending, isLoading: trendingLoading, isError: trendingError } = useGetTrendingQuery(undefined, { skip: !ready });

  return (
    <aside className="hidden w-72 shrink-0 xl:block">
      <div className="sticky top-22 space-y-4">
        {potd && (
          <section className="rounded-xl bg-gradient-to-br from-indigo-50 to-purple-100 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-amber-400 text-[10px] text-white">★</span>
              Poll of the Day
            </h2>
            <p className="mt-3 text-sm font-semibold text-gray-900">{potd.title}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-gray-500">{formatVotes(potd.vote_count)}</span>
              <Link href={`/poll/${potd.id}`} className="brand-gradient rounded-md px-3 py-1.5 text-xs font-semibold text-white">
                {potd.my_reaction.is_voted ? "See Results" : "Vote Now"}
              </Link>
            </div>
          </section>
        )}

        <section className="rounded-xl border border-gray-100 bg-white p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <svg className="h-4 w-4 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m3 17 6-6 4 4 8-8" />
              <path d="M14 7h7v7" />
            </svg>
            Trending Polls
          </h2>
          {!ready || trendingLoading ? (
            <ul className="mt-3 space-y-3" aria-hidden>
              {[0, 1, 2].map((i) => (
                <li key={i} className="animate-pulse space-y-1.5">
                  <div className="h-3 w-5/6 rounded bg-gray-200" />
                  <div className="h-2.5 w-16 rounded bg-gray-100" />
                </li>
              ))}
            </ul>
          ) : trendingError ? (
            <p className="mt-3 text-xs text-gray-500">Couldn&apos;t load trending polls.</p>
          ) : !trending?.length ? (
            <p className="mt-3 text-xs text-gray-500">Nothing trending right now.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {trending.map((p) => (
                <li key={p.id} className="py-2.5">
                  <Link href={`/poll/${p.id}`} className="block text-xs font-semibold text-gray-900 hover:text-indigo-600">{p.title}</Link>
                  <p className="mt-0.5 text-[11px] text-gray-500">{formatVotes(p.vote_count)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}
