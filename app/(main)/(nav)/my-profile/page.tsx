import type { Metadata } from "next";
import { MyProfileView } from "@/components/profile/MyProfileView";

export const metadata: Metadata = { title: "My Profile · Pollable" };

export default function MyProfilePage() {
  return (
    <div className="flex gap-6">
      <main className="min-w-0 max-w-2xl flex-1">
        <MyProfileView />
      </main>
    </div>
  );
}
