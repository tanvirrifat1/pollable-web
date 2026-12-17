import type { Metadata } from "next";
import { Composer } from "@/components/feed/Composer";
import { HomeFeed } from "@/components/feed/PollLists";
import { RightRail } from "@/components/feed/RightRail";

export const metadata: Metadata = { title: "Home · Pollable" };

export default function HomePage() {
  return (
    <div className="flex gap-6">
      <main className="mx-auto w-full max-w-xl min-w-0 flex-1 space-y-4">
        <h1 className="sr-only">Home feed</h1>
        <Composer />
        <HomeFeed />
      </main>
      <RightRail />
    </div>
  );
}
