import type { Metadata } from "next";
import { SavedFeed } from "@/components/feed/PollLists";

export const metadata: Metadata = { title: "Saved Polls · Pollable" };

export default function SavedPollsPage() {
  return (
    <main className="max-w-2xl space-y-4">
      <h1 className="text-lg font-semibold text-gray-900">Saved Polls</h1>
      <SavedFeed />
    </main>
  );
}
