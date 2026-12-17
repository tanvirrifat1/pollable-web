import type { ApiChatMessage, ApiChatRoom, ApiChatUser, ApiMessageRequest, ApiReadCount } from "@/lib/api/types";
import type { User } from "./types";
import { hueFor, timeAgo } from "./poll-adapter";

export type ChatMessage = {
  id: number;
  from: "me" | "them";
  text?: string;
  imageUrl?: string;
  createdAt: string;
};

export type ChatPeer = User & { userId: number };

export type Conversation = {
  /** Room UUID: what the room socket and the URL use. */
  id: string;
  roomId: number;
  peer: ChatPeer;
  online: boolean;
  lastSeen: string | null;
  unread: number;
  lastMessage: ChatMessage | null;
  /** Last message time, or when the room was made; the list is sorted by this. */
  updatedAt: string;
  /** I blocked this person (sending is refused until I unblock). */
  blockedByMe: boolean;
  /** Set for a pending message request someone sent me. */
  requestId?: number;
};

export const toChatPeer = (u: ApiChatUser): ChatPeer => ({
  id: String(u.id),
  userId: u.id,
  name: u.name?.trim() || u.username,
  username: u.username,
  avatarHue: hueFor(u.username),
  avatarUrl: u.full_image,
});

export const toChatMessage = (m: ApiChatMessage, meId: number): ChatMessage => ({
  id: m.id,
  from: m.sender === meId ? "me" : "them",
  text: m.message_type === "text" ? (m.content ?? "") : m.content || undefined,
  imageUrl: m.message_type === "image" ? (m.full_image ?? undefined) : undefined,
  createdAt: m.created_at,
});

export function toConversation(r: ApiChatRoom, meId: number): Conversation | null {
  const other = r.members.find((m) => m.user !== meId);
  if (!other) return null;
  return {
    id: r.room_uuid,
    roomId: r.id,
    peer: toChatPeer(other.user_data),
    online: other.is_active,
    lastSeen: other.last_seen,
    unread: r.read_info.unread_count,
    lastMessage: r.last_message ? toChatMessage(r.last_message, meId) : null,
    updatedAt: r.last_message?.created_at ?? r.created_at,
    blockedByMe: !!r.last_message?.unblock_button,
  };
}

/** A pending request shows as a conversation in the "requests" view. */
export const requestToConversation = (r: ApiMessageRequest): Conversation | null =>
  r.chat_room_uuid && r.chat_room_id
    ? {
        id: r.chat_room_uuid,
        roomId: r.chat_room_id,
        peer: toChatPeer(r.sender_data),
        online: false,
        lastSeen: null,
        unread: 0,
        lastMessage: null,
        updatedAt: r.created_at,
        blockedByMe: false,
        requestId: r.id,
      }
    : null;

/** My unread count from the per-member counts the sockets send with message events. */
export const myUnread = (rc: ApiReadCount | undefined, meId: number) => rc?.read_status?.find((s) => s.user_id === meId)?.unread_count;

export const sortConversations = (list: Conversation[]) => [...list].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

export const lastMessagePreview = (c: Conversation) => {
  if (c.requestId) return "Wants to send you a message";
  const last = c.lastMessage;
  if (!last) return "Say hi 👋";
  const body = last.imageUrl ? "Sent a photo" : (last.text ?? "");
  return last.from === "me" ? `You: ${body}` : body;
};

/** "2:34 PM" today, "Dec 12, 2:34 PM" otherwise. */
export function messageTime(iso: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${time}`;
}

/** "Active now", "Active 5m ago", or the username when we know nothing. */
export function presenceLabel(c: Conversation) {
  if (c.online) return "Active now";
  if (c.lastSeen) {
    const ago = timeAgo(c.lastSeen);
    return `Active ${ago === "Just now" ? "just now" : ago}`;
  }
  return `@${c.peer.username}`;
}

export const listTime = (c: Conversation) => (c.lastMessage ? timeAgo(c.lastMessage.createdAt) : "");
