import type { Metadata } from "next";
import { Suspense } from "react";
import { Messenger } from "@/components/messages/Messenger";

export const metadata: Metadata = { title: "Messages · Pollable" };

export default function MessagesPage() {
  return (
    <div className="flex gap-6">
      <main className="min-w-0 flex-1">
        <h1 className="sr-only">Messages</h1>
        <Suspense fallback={<div className="h-[calc(100dvh-12rem)] min-h-[420px] rounded-xl border border-gray-100 bg-gray-50 lg:h-[calc(100dvh-7.5rem)]" />}>
          <Messenger />
        </Suspense>
      </main>
    </div>
  );
}
