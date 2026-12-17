import type { Metadata } from "next";
import { BlockedUsersList } from "./BlockedUsersList";

export const metadata: Metadata = { title: "Blocked Users · Settings · Pollable" };

export default function BlockedUsersPage() {
  return (
    <div className="max-w-xl">
      <h1 className="text-lg font-semibold text-gray-900">Blocked Users</h1>
      <p className="mt-2 text-xs text-gray-600">
        Once you block someone, that person can no longer see your polls, start a conversation with you, or add you as a friend.
      </p>
      <BlockedUsersList />
    </div>
  );
}
