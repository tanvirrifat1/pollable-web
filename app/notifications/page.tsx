import type { Metadata } from "next";
import { PageHeader } from "@/components/app/PageHeader";
import { NotificationList } from "./NotificationList";

export const metadata: Metadata = { title: "Notifications · Pollable" };

export default function NotificationsPage() {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <PageHeader title="Notifications" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <NotificationList />
      </main>
    </div>
  );
}
