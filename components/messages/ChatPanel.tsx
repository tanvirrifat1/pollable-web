"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import type { ApiChatMessage } from "@/lib/api/types";
import { useChatSocket } from "@/lib/chat/useChatSocket";
import { imageToDataUrl } from "@/lib/image";
import { messageTime, presenceLabel, toChatMessage, type ChatMessage, type Conversation } from "@/lib/messages";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type RoomEvent =
  | { type: "message_list"; data: ApiChatMessage[] }
  | { type: "new_message"; data: ApiChatMessage }
  | { type: "message_deleted"; message_id: number }
  | { type: "user_status_changed"; user_id: number; is_active: boolean; last_seen?: string | null }
  | { type: "messages_read"; user_id: number }
  | { type: "error"; message: string };

function Bubble({ m, name, onDelete }: { m: ChatMessage; name: string; onDelete?: () => void }) {
  const mine = m.from === "me";
  return (
    <div className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
      {!mine && <span className="mb-1 text-[10px] text-gray-500">{name}</span>}
      <div className={`flex max-w-[75%] items-center gap-1.5 ${mine ? "flex-row-reverse" : ""}`}>
        <div
          className={`overflow-hidden whitespace-pre-wrap break-words rounded-lg text-xs ${m.imageUrl ? "" : "px-3 py-2"} ${
            mine ? "bg-blue-500 text-white" : "bg-indigo-50 text-gray-900"
          }`}
        >
          {m.imageUrl ? (
            <a href={m.imageUrl} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element -- remote chat image */}
              <img src={m.imageUrl} alt="Sent image" className="max-h-60 object-cover" />
            </a>
          ) : (
            m.text
          )}
        </div>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete message"
            className="rounded p-1 text-gray-400 opacity-0 hover:bg-gray-100 hover:text-red-500 focus:opacity-100 group-hover:opacity-100"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
          </button>
        )}
      </div>
      <span className="mt-1 text-[10px] text-gray-500">{messageTime(m.createdAt)}</span>
    </div>
  );
}

function HeaderMenu({ conversation, onDelete, onBlock, onUnblock }: { conversation: Conversation; onDelete: () => void; onBlock: () => void; onUnblock: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const item = "block w-full px-3 py-2 text-left text-xs hover:bg-gray-50";
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Conversation options" aria-expanded={open} className="rounded p-1 text-gray-600 hover:bg-gray-100">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-10 mt-1 w-44 overflow-hidden rounded-lg border border-gray-100 bg-white py-1 shadow-lg">
          <Link role="menuitem" href={`/profile/${conversation.peer.username}`} className={`${item} text-gray-700`}>View profile</Link>
          {conversation.blockedByMe ? (
            <button role="menuitem" type="button" onClick={() => { setOpen(false); onUnblock(); }} className={`${item} text-gray-700`}>Unblock</button>
          ) : (
            <button role="menuitem" type="button" onClick={() => { setOpen(false); onBlock(); }} className={`${item} text-gray-700`}>Block</button>
          )}
          <button role="menuitem" type="button" onClick={() => { setOpen(false); onDelete(); }} className={`${item} text-red-600`}>Delete conversation</button>
        </div>
      )}
    </div>
  );
}

export function ChatPanel({
  meId,
  conversation,
  isRequest,
  accepting,
  onBack,
  onAccept,
  onDelete,
  onBlock,
  onUnblock,
  onPresence,
}: {
  meId: number;
  conversation: Conversation;
  isRequest: boolean;
  accepting: boolean;
  onBack: () => void;
  onAccept: () => void;
  onDelete: () => void;
  onBlock: () => void;
  onUnblock: () => void;
  onPresence: (userId: number, online: boolean, lastSeen?: string | null) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [sendingImage, setSendingImage] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const room = useChatSocket<RoomEvent>(`/ws/chats/${conversation.id}/`, (e, send) => {
    switch (e.type) {
      case "message_list":
        setMessages(e.data.map((m) => toChatMessage(m, meId)));
        break;
      case "new_message": {
        const msg = toChatMessage(e.data, meId);
        setMessages((l) => (l?.some((m) => m.id === msg.id) ? l : [...(l ?? []), msg]));
        if (msg.from === "me") setSendingImage(false);
        // We're looking at the room, so their message is read right away.
        else send({ type: "mark_read" });
        break;
      }
      case "message_deleted":
        setMessages((l) => l && l.filter((m) => m.id !== e.message_id));
        break;
      case "user_status_changed":
        if (e.user_id !== meId) onPresence(e.user_id, e.is_active, e.last_seen);
        break;
      case "error":
        setSendingImage(false);
        setError(e.message);
        break;
    }
  });

  const count = messages?.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conversation.id, count]);

  const connected = room.status === "open";
  const canSend = connected && !conversation.blockedByMe;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    if (!room.send({ type: "chat_message", message_type: "text", content: body })) return setError("You're offline. Reconnecting…");
    setError(undefined);
    setText("");
  };

  const sendImage = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file");
    if (file.size > MAX_IMAGE_BYTES) return setError("Images must be 5MB or smaller");
    setError(undefined);
    setSendingImage(true);
    try {
      const image = await imageToDataUrl(file, 1280, 0.8);
      if (!room.send({ type: "chat_message", message_type: "image", content: "", image })) {
        setSendingImage(false);
        setError("You're offline. Reconnecting…");
      }
    } catch {
      setSendingImage(false);
      setError("Couldn't read that image");
    }
  };

  const deleteMessage = (id: number) => {
    if (!window.confirm("Delete this message for everyone?")) return;
    if (!room.send({ type: "message_deleted", message_id: id })) setError("You're offline. Reconnecting…");
  };

  const name = conversation.peer.name;

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col" aria-label={`Conversation with ${name}`}>
      <header className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <button type="button" onClick={onBack} aria-label="Back to conversations" className="rounded p-1 text-gray-600 hover:bg-gray-100 md:hidden">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <Link href={`/profile/${conversation.peer.username}`} className="shrink-0">
          <Avatar name={name} hue={conversation.peer.avatarHue} src={conversation.peer.avatarUrl} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
          <p className={`text-[11px] ${conversation.online ? "text-green-600" : "text-gray-500"}`}>{presenceLabel(conversation)}</p>
        </div>
        <HeaderMenu conversation={conversation} onDelete={onDelete} onBlock={onBlock} onUnblock={onUnblock} />
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite" aria-busy={messages === null}>
        {messages === null ? (
          <p className="pt-10 text-center text-xs text-gray-400">{room.status === "closed" ? "Can't reach the chat server. Retrying…" : "Loading messages…"}</p>
        ) : messages.length === 0 ? (
          <p className="pt-10 text-center text-xs text-gray-500">This is the start of your conversation with {name}.</p>
        ) : (
          messages.map((m) => <Bubble key={m.id} m={m} name={name} onDelete={m.from === "me" && !isRequest ? () => deleteMessage(m.id) : undefined} />)
        )}
        {sendingImage && <p className="text-right text-[10px] text-gray-400">Sending photo…</p>}
      </div>

      {isRequest ? (
        <div className="border-t border-gray-100 p-4">
          <p className="text-[11px] leading-relaxed text-gray-600">
            If you accept, {name} will be able to message you and may see information like your active status and when you&apos;ve read messages.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <button type="button" onClick={onBlock} className="rounded-lg bg-gray-50 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50">Block</button>
            <button type="button" onClick={onDelete} className="rounded-lg bg-gray-50 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50">Delete</button>
            <button type="button" onClick={onAccept} disabled={accepting} className="brand-gradient rounded-lg py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60">
              {accepting ? "Accepting…" : "Accept"}
            </button>
          </div>
        </div>
      ) : conversation.blockedByMe ? (
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 p-4 text-xs text-gray-600">
          <span>You blocked {name}. Unblock them to send messages.</span>
          <button type="button" onClick={onUnblock} className="rounded-lg border border-gray-200 px-3 py-1.5 font-semibold text-gray-800 hover:bg-gray-50">Unblock</button>
        </div>
      ) : (
        <form onSubmit={submit} className="border-t border-gray-100 p-3">
          {error && <p role="alert" className="mb-2 text-[11px] text-red-500">{error}</p>}
          {!connected && messages !== null && <p className="mb-2 text-[11px] text-amber-600">Reconnecting…</p>}
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message..."
                aria-label="Type a message"
                maxLength={2000}
                className="flex-1 bg-transparent py-2 text-xs outline-none placeholder:text-gray-400"
              />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={!canSend || sendingImage} aria-label="Send an image" className="text-gray-500 hover:text-indigo-600 disabled:opacity-40">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" />
                </svg>
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { sendImage(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
            <button type="submit" disabled={!text.trim() || !canSend} aria-label="Send message" className="brand-gradient flex h-8 w-8 items-center justify-center rounded-lg text-white disabled:opacity-50">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />
              </svg>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
