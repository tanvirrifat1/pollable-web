"use client";

import { useState } from "react";
import Link from "next/link";
import { GradientButton, SavedNote } from "@/components/app/form";
import { TopicPicker } from "@/components/settings/TopicPicker";
import { errorMessage, useGetMyInterestsQuery, useUpdateInterestsMutation } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

export function InterestsForm() {
  const { ready, signedIn } = useSession();
  const { data: mine, isError, refetch } = useGetMyInterestsQuery(undefined, { skip: !signedIn });

  if (ready && !signedIn)
    return (
      <p className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to choose your interests.
      </p>
    );
  if (isError)
    return (
      <p className="text-center text-sm text-red-600">
        Couldn&apos;t load your interests. <button type="button" onClick={() => refetch()} className="font-medium underline">Try again</button>
      </p>
    );
  if (!mine) return <div className="h-80 animate-pulse rounded-xl bg-gray-50" aria-label="Loading interests" />;
  // Mounted once the saved list arrives, so the picker starts from it.
  return <Inner saved={mine} />;
}

function Inner({ saved }: { saved: number[] }) {
  const [selected, setSelected] = useState(saved);
  const [updateInterests, { isLoading: saving }] = useUpdateInterestsMutation();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = selected.length !== saved.length || selected.some((id) => !saved.includes(id));

  const save = async () => {
    if (!selected.length) return setError("Pick at least one topic");
    setError(null);
    try {
      await updateInterests(selected).unwrap();
      setDone(true);
    } catch (e) {
      setError(errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't save your interests"));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-sm font-semibold text-gray-900">Interests</h1>
        <p className="mt-1 text-xs text-gray-600">Pick the topics you care about. Your home feed shows more polls from them.</p>
      </div>
      <TopicPicker
        value={selected}
        onChange={(v) => {
          setDone(false);
          setSelected(v);
        }}
      />
      <p className="text-xs text-gray-500">{selected.length} selected</p>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      <div className="flex items-center gap-3">
        <GradientButton type="button" onClick={save} loading={saving} disabled={!changed || saving}>
          {saving ? "Saving…" : "Save Changes"}
        </GradientButton>
        <SavedNote show={done && !changed} />
      </div>
    </div>
  );
}
