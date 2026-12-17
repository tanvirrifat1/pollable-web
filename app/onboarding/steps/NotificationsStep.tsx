"use client";

import { useState } from "react";
import { StepActions, StepHeader } from "./ui";

const ITEMS = [
  { title: "New votes on your polls", desc: "See who's engaging with your content" },
  { title: "Comments & Replies", desc: "Join the conversation in real-time" },
  { title: "Poll Results", desc: "See when voting trends change" },
  { title: "New Followers", desc: "Know when someone follows you" },
];

export function NotificationsStep({ onNext, submitting }: { onNext: () => void; submitting: boolean }) {
  const [loading, setLoading] = useState(false);

  const allow = async () => {
    setLoading(true);
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        // Browser permission only; the backend's push (FCM) is set up for the mobile app.
        await Notification.requestPermission();
      }
    } finally {
      setLoading(false);
      onNext();
    }
  };

  return (
    <div>
      <div className="mb-3 flex justify-center">
        <span className="brand-gradient flex h-11 w-11 items-center justify-center rounded-full text-white">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
          </svg>
        </span>
      </div>
      <StepHeader title="Stay Updated" subtitle="Get notified when people vote on your polls, comment, or when new polls match your interests" />
      <ul className="space-y-3">
        {ITEMS.map(({ title, desc }) => (
          <li key={title} className="flex gap-3 rounded-lg bg-gray-50 px-3 py-3">
            <span className="w-1 shrink-0 rounded-full bg-indigo-500" />
            <div>
              <p className="text-xs font-semibold text-gray-900">{title}</p>
              <p className="mt-0.5 text-xs text-gray-600">{desc}</p>
            </div>
          </li>
        ))}
      </ul>
      <StepActions primary="Allow Notifications" onPrimary={allow} onSkip={onNext} loading={loading || submitting} />
    </div>
  );
}
