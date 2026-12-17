"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ApiPoll } from "@/lib/api/types";
import { timeAgo } from "@/lib/poll-adapter";
import { errorMessage, useDeletePollMutation, useGetMyDraftsQuery, usePublishDraftMutation } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

const TYPE_LABEL: Record<ApiPoll["poll_type"], string> = { text_only: "Text poll", single_image: "Image poll", multiple_images: "Image per option" };

/** What still stops a draft from being published as it is, if anything. */
function missing(d: ApiPoll): string | null {
  if (!d.title.trim()) return "Add a question";
  if (d.options.filter((o) => o.title.trim() || o.image).length < 2) return "Add at least 2 options";
  if (!d.topics.length) return "Choose a topic";
  return null;
}

export function DraftList() {
  const { ready, signedIn } = useSession();
  const { data: drafts, isLoading, isError, refetch } = useGetMyDraftsQuery(undefined, { skip: !signedIn });

  const header = (
    <div className="mb-4 flex items-center justify-between">
      <h1 className="text-base font-semibold text-gray-900">Drafts</h1>
      <Link href="/create" className="brand-gradient rounded-md px-3 py-1.5 text-xs font-semibold text-white">New Poll</Link>
    </div>
  );

  if (ready && !signedIn)
    return (
      <>
        {header}
        <p className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
          <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to see your drafts.
        </p>
      </>
    );

  return (
    <>
      {header}
      {isLoading || !drafts ? (
        isError ? (
          <p className="text-center text-sm text-red-600">
            Couldn&apos;t load your drafts. <button type="button" onClick={() => refetch()} className="font-medium underline">Try again</button>
          </p>
        ) : (
          <div className="space-y-3" aria-label="Loading drafts">
            {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-50" />)}
          </div>
        )
      ) : !drafts.length ? (
        <p className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
          No drafts yet. Use <span className="font-medium">Save as Draft</span> while creating a poll to finish it later.
        </p>
      ) : (
        <ul className="space-y-3">
          {drafts.map((d) => <DraftCard key={d.id} draft={d} />)}
        </ul>
      )}
    </>
  );
}

function DraftCard({ draft }: { draft: ApiPoll }) {
  const router = useRouter();
  const [publish, { isLoading: publishing }] = usePublishDraftMutation();
  const [remove, { isLoading: deleting }] = useDeletePollMutation();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocker = missing(draft);
  const image = draft.image ?? draft.options.find((o) => o.image)?.image ?? null;

  const onPublish = async () => {
    setError(null);
    try {
      const poll = await publish(draft.id).unwrap();
      router.push(`/poll/${poll.id}`);
    } catch (e) {
      setError(errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't publish this draft"));
    }
  };

  const onDelete = async () => {
    setError(null);
    try {
      await remove(draft.id).unwrap();
    } catch (e) {
      setConfirming(false);
      setError(errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't delete this draft"));
    }
  };

  return (
    <li className="rounded-xl border border-gray-100 bg-white p-4">
      <div className="flex gap-3">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- server image thumbnail
          <img src={image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-gray-900">{draft.title || "Untitled poll"}</p>
          {draft.tags.length > 0 && <p className="mt-0.5 truncate text-[11px] text-indigo-600">{draft.tags.map((t) => `#${t.title}`).join(" ")}</p>}
          <p className="mt-1 text-[11px] text-gray-500">
            {TYPE_LABEL[draft.poll_type] ?? "Poll"} · {draft.options.length} option{draft.options.length === 1 ? "" : "s"}
            {draft.topics.length > 0 && ` · ${draft.topics.map((t) => t.title).join(", ")}`} · Saved {timeAgo(draft.created_at)}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link href={`/create?draft=${draft.id}`} className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50">Edit</Link>
        <button
          type="button"
          onClick={onPublish}
          disabled={!!blocker || publishing || deleting}
          title={blocker ?? undefined}
          className="brand-gradient rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {publishing ? "Publishing…" : "Publish"}
        </button>
        {confirming ? (
          <span className="flex items-center gap-2 text-xs text-gray-700">
            Delete this draft?
            <button type="button" onClick={onDelete} disabled={deleting} className="font-semibold text-red-600 hover:underline disabled:opacity-60">{deleting ? "Deleting…" : "Delete"}</button>
            <button type="button" onClick={() => setConfirming(false)} disabled={deleting} className="text-gray-500 hover:underline">Cancel</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="ml-auto rounded-md px-2 py-1.5 text-xs text-red-500 hover:bg-red-50">Delete</button>
        )}
      </div>
      {blocker && <p className="mt-2 text-[11px] text-amber-700">{blocker} before publishing. Use Edit to finish it.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </li>
  );
}
