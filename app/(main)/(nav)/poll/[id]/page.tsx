import { Suspense } from "react";
import type { Metadata } from "next";
import { PollDetail } from "./PollDetail";

export const metadata: Metadata = { title: "Poll · Pollable" };

export default function PollPage({ params }: PageProps<"/poll/[id]">) {
  // Polls are loaded in the browser, so read the id inside Suspense and stream it in
  // behind a placeholder instead of blocking the navigation.
  return (
    <Suspense fallback={<main className="max-w-2xl"><div className="h-64 animate-pulse rounded-xl border border-gray-100 bg-white" /></main>}>
      <PollFromParams params={params} />
    </Suspense>
  );
}

async function PollFromParams({ params }: { params: PageProps<"/poll/[id]">["params"] }) {
  const { id } = await params;
  return <PollDetail id={id} />;
}
