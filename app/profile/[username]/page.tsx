import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/app/PageHeader";
import { ProfileView } from "@/components/profile/ProfileView";
import { ShareProfileButton } from "./ShareProfileButton";

export async function generateMetadata({ params }: PageProps<"/profile/[username]">): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${decodeURIComponent(username)} · Pollable` };
}

export default function ProfilePage({ params }: PageProps<"/profile/[username]">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <PageHeader showBackLabel={false} right={<ShareProfileButton />} />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
        {/* Profiles render on demand, so read the username inside Suspense. */}
        <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl border border-gray-100 bg-white" aria-label="Loading profile" />}>
          <ProfileFromParams params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function ProfileFromParams({ params }: { params: PageProps<"/profile/[username]">["params"] }) {
  const { username } = await params;
  return <ProfileView username={decodeURIComponent(username)} />;
}
