"use client";

import { Avatar } from "@/components/app/Avatar";
import { lastMessagePreview, listTime, type Conversation } from "@/lib/messages";

export function ConversationList({
  items,
  selectedId,
  onSelect,
  empty = "No conversations found.",
}: {
  items: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  empty?: string;
}) {
  if (!items.length) return <p className="px-4 py-10 text-center text-xs text-gray-500">{empty}</p>;
  return (
    <ul>
      {items.map((c) => {
        const active = c.id === selectedId;
        const unread = c.unread > 0 || !!c.requestId;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              aria-current={active ? "true" : undefined}
              className={`flex w-full items-start gap-3 border-l-2 px-4 py-3 text-left transition ${
                active ? "border-blue-500 bg-blue-50" : "border-transparent hover:bg-gray-50"
              }`}
            >
              <span className="relative">
                <Avatar name={c.peer.name} hue={c.peer.avatarHue} src={c.peer.avatarUrl} />
                {c.online && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-white" aria-label="Online" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-gray-900">{c.peer.name}</span>
                  <span className="shrink-0 text-[10px] text-gray-500">{listTime(c)}</span>
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className={`block min-w-0 flex-1 truncate text-xs ${unread ? "font-semibold text-gray-900" : "text-gray-600"}`}>{lastMessagePreview(c)}</span>
                  {c.unread > 0 && (
                    <span className="shrink-0 rounded-full bg-blue-500 px-1.5 text-[10px] font-semibold leading-4 text-white" aria-label={`${c.unread} unread`}>
                      {c.unread > 99 ? "99+" : c.unread}
                    </span>
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
