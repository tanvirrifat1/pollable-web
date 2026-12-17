import type { Metadata } from "next";
import { Suspense } from "react";
import { CreatePollForm } from "@/components/create/CreatePollForm";

export const metadata: Metadata = { title: "Create Poll · Pollable" };

export default function CreatePollPage() {
  return (
    <div className="flex gap-6">
      <main className="min-w-0 flex-1">
        <h1 className="sr-only">Create Poll</h1>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-50" />}>
          <CreatePollForm />
        </Suspense>
      </main>
    </div>
  );
}
