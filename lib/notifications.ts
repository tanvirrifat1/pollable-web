"use client";

import type { ApiNotification } from "@/lib/api/types";
import { useChatSocket } from "@/lib/chat/useChatSocket";
import type { User } from "@/lib/types";
import { hueFor } from "@/lib/poll-adapter";
import { api } from "@/lib/store/api";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";

export type NotificationView = {
  id: number;
  type: string;
  unread: boolean;
  actor: (User & { userId: number }) | null;
  title: string;
  /** Poll the notification is about. */
  pollTitle?: string;
  /** Extra text: a report reason, or the body when there's no poll. */
  detail?: string;
  /** Where clicking it goes; null when there's nothing to open. */
  href: string | null;
  /** follow: I already follow (or asked to follow) the actor, so no Follow back button. */
  alreadyFollowing: boolean;
  /** follow_request: the relationship to accept. */
  relationshipId?: number;
  createdAt: string;
};

type FollowRequestBody = { relationship_id?: number; sender_id?: number; sender_username?: string; sender_name?: string };

function parseJson(body: string | null): FollowRequestBody | null {
  if (!body?.trim().startsWith("{")) return null;
  try {
    return JSON.parse(body) as FollowRequestBody;
  } catch {
    return null;
  }
}

const toActor = (u: { id: number; username: string; name?: string | null; full_image?: string | null }) => ({
  id: String(u.id),
  userId: u.id,
  username: u.username,
  name: u.name?.trim() || u.username,
  avatarHue: hueFor(u.username),
  avatarUrl: u.full_image ?? null,
});

export function toNotificationView(n: ApiNotification): NotificationView {
  const request = n.notification_type === "follow_request" ? parseJson(n.body) : null;
  const actor = n.from_user
    ? toActor(n.from_user)
    : request?.sender_id && request.sender_username
      ? toActor({ id: request.sender_id, username: request.sender_username, name: request.sender_name })
      : null;

  const title = request ? `${actor?.name ?? "Someone"} requested to follow you` : n.title?.trim() || "Notification";
  const body = request ? undefined : n.body?.trim() || undefined;
  const pollTitle = n.poll_info?.title;

  let href: string | null = null;
  if (n.poll_info) href = `/poll/${n.poll_info.id}`;
  else if (n.notification_type.startsWith("message") && actor) href = `/messages?user=${actor.userId}`;
  else if (actor) href = `/profile/${encodeURIComponent(actor.username)}`;

  return {
    id: n.id,
    type: n.notification_type,
    unread: !n.is_read,
    actor,
    title,
    pollTitle,
    // Poll notifications repeat the poll title in the body; keep only other text (e.g. a report reason).
    detail: body && body !== pollTitle ? body : undefined,
    href,
    alreadyFollowing: !!(n.from_user?.is_following || n.from_user?.follow_request_sent),
    relationshipId: request?.relationship_id,
    createdAt: n.created_at,
  };
}

/**
 * Listens on ws/notifications/ while signed in and refreshes the list and the unread
 * count when a new notification arrives.
 */
export function useLiveNotifications() {
  const dispatch = useAppDispatch();
  const signedIn = useAppSelector((s) => !!s.auth.token);
  useChatSocket<{ type: string }>(signedIn ? "/ws/notifications/" : null, (e) => {
    if (e.type === "new_notification") dispatch(api.util.invalidateTags(["Notifications", "NotificationCount"]));
  });
}
