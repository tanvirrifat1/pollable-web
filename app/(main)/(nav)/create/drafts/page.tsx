import type { Metadata } from "next";
import { DraftList } from "@/components/create/DraftList";

export const metadata: Metadata = { title: "Drafts · Pollable" };

export default function DraftsPage() {
  return (
    <div className="flex gap-6">
      <main className="min-w-0 flex-1">
        <DraftList />
      </main>
    </div>
  );
}
