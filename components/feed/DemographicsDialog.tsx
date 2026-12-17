"use client";

import Link from "next/link";
import { Modal } from "@/components/app/Modal";
import type { ApiDemographicGroup } from "@/lib/api/types";
import type { Poll } from "@/lib/types";
import { errorMessage, useGetDemographicsQuery } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

const COLORS = ["#6366f1", "#a855f7", "#38bdf8", "#f472b6", "#34d399", "#f59e0b"];
export function DemographicsDialog({ poll, open, onClose, hasVoted }: { poll: Poll; open: boolean; onClose: () => void; hasVoted: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title="Demographics" className="max-w-lg">
      <p className="text-sm font-semibold text-gray-900">{poll.question}</p>

      {!hasVoted ? (
        <p className="mt-6 rounded-lg bg-indigo-50 px-4 py-6 text-center text-xs text-indigo-700">Vote on this poll to see how different groups answered.</p>
      ) : (
        // Only mounted while open, so closed dialogs don't fetch.
        open && poll.remote && <RemoteDemographics pollId={poll.remote.id} />
      )}
    </Modal>
  );
}

/** Who voted on a backend poll, by age / gender / ethnicity (share of all voters). */
function RemoteDemographics({ pollId }: { pollId: number }) {
  const { me } = useSession();
  const { data, isLoading, error } = useGetDemographicsQuery(pollId);
  if (isLoading) return <p className="mt-6 text-center text-xs text-gray-400">Loading demographics…</p>;
  if (error || !data) return <p className="mt-6 text-center text-xs text-red-600">{errorMessage(error, "Couldn't load demographics")}</p>;
  if (!data.total_votes) return <p className="mt-6 text-center text-xs text-gray-500">No votes yet.</p>;

  const sections: { title: string; groups: ApiDemographicGroup[]; premium: boolean }[] = [
    { title: "Age", groups: data.age, premium: false },
    { title: "Gender", groups: data.gender, premium: false },
    { title: "Ethnicity", groups: data.ethnicity, premium: true },
  ];
  return (
    <>
      <p className="mt-1 text-[11px] text-gray-500">Based on {data.total_votes.toLocaleString("en-US")} votes</p>
      <div className="mt-4 space-y-5">
        {sections.map((section) => {
          const locked = section.premium && !me?.is_premium;
          return (
            <section key={section.title} className="relative">
              <h3 className="mb-2 text-xs font-semibold text-gray-800">
                {section.title}
                {section.premium && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">Premium</span>}
              </h3>
              <div className={`space-y-2 ${locked ? "pointer-events-none select-none blur-[3px]" : ""}`} aria-hidden={locked}>
                {section.groups.length ? (
                  section.groups.map((g, i) => (
                    <div key={g.label} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 truncate text-[11px] text-gray-600" title={g.label}>{g.label}</span>
                      <div className="h-4 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <span className="block h-full rounded-full" style={{ width: `${Math.max(g.percentage, 1)}%`, background: COLORS[i % COLORS.length] }} />
                      </div>
                      <span className="w-10 shrink-0 text-right text-[11px] font-semibold text-gray-800">{Math.round(g.percentage)}%</span>
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-gray-400">Not enough data</p>
                )}
              </div>
              {locked && (
                <div className="absolute inset-0 top-6 flex items-center justify-center">
                  <Link href="/upgrade" className="brand-gradient rounded-md px-3 py-1.5 text-xs font-semibold text-white shadow">
                    Upgrade to unlock
                  </Link>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

