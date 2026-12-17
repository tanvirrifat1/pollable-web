"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ApiChatMessage, ApiChatRoom, ApiMessageRequest, ApiReadCount } from "@/lib/api/types";
import { useChatSocket } from "@/lib/chat/useChatSocket";
import { myUnread, requestToConversation, sortConversations, toChatMessage, toConversation, type Conversation } from "@/lib/messages";
import { api, errorMessage, useAcceptMessageRequestMutation, useBlockUserMutation, useDeleteChatMutation, useStartChatMutation, useUnblockUserMutation } from "@/lib/store/api";
import { useAppDispatch } from "@/lib/store/hooks";
import { useSession } from "@/lib/store/session";
import { ChatPanel } from "./ChatPanel";
import { ConversationList } from "./ConversationList";

type View = "inbox" | "requests";

const frame = "flex h-[calc(100dvh-12rem)] min-h-[420px] lg:h-[calc(100dvh-7.5rem)] overflow-hidden rounded-xl border border-gray-100 bg-white";

type ListEvent =
  | { type: "chat_list"; data: ApiChatRoom[] }
  | { type: "new_message"; data: ApiChatMessage; read_count?: ApiReadCount }
  | { type: "user_status_changed"; user_id: number; is_active: boolean; last_seen?: string | null };

type RequestEvent = { type: "message_requests"; data: ApiMessageRequest[] } | { type: string };

export function Messenger() {
  const { ready, signedIn, me } = useSession();
  if (ready && !signedIn) {
    return (
      <div className={`${frame} items-center justify-center`}>
        <div className="text-center">
          <p className="text-sm text-gray-700">Sign in to see your messages.</p>
          <Link href="/login" className="brand-gradient mt-3 inline-block rounded-lg px-4 py-2 text-xs font-semibold text-white">Sign in</Link>
        </div>
      </div>
    );
  }
  if (!me) return <div className={`${frame} bg-gray-50`} aria-busy="true" />;
  return <Inbox meId={me.id} />;
}

function Inbox({ meId }: { meId: number }) {
  // `/messages?user=<id or username>` opens (or starts) a conversation with that person.
  const target = useSearchParams().get("user");
  const dispatch = useAppDispatch();
  const [rooms, setRooms] = useState<Conversation[] | null>(null);
  const [requests, setRequests] = useState<Conversation[]>([]);
  const [view, setView] = useState<View>("inbox");
  // undefined = nothing picked yet (falls back to the ?user= conversation), null = closed.
  const [selectedId, setSelectedId] = useState<string | null | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string>();

  const [startChat] = useStartChatMutation();
  const [acceptRequest, { isLoading: accepting }] = useAcceptMessageRequestMutation();
  const [deleteChat] = useDeleteChatMutation();
  const [blockUser] = useBlockUserMutation();
  const [unblockUser] = useUnblockUserMutation();

  const matchesTarget = (c: Conversation) => !!target && (c.peer.username === target || String(c.peer.userId) === target);
  const targetRoom = rooms?.find(matchesTarget);
  const activeId = selectedId === undefined ? (targetRoom?.id ?? null) : selectedId;

  // Socket handlers read the latest values through refs.
  const activeRef = useRef(activeId);
  const roomsRef = useRef(rooms);
  useEffect(() => {
    activeRef.current = activeId;
    roomsRef.current = rooms;
  });

  const list = useChatSocket<ListEvent>("/ws/chats/", (e, send) => {
    if (e.type === "chat_list") {
      const next = e.data.map((r) => toConversation(r, meId)).filter((c): c is Conversation => !!c);
      setRooms(sortConversations(next.map((c) => (c.id === activeRef.current ? { ...c, unread: 0 } : c))));
    } else if (e.type === "new_message") {
      const msg = toChatMessage(e.data, meId);
      const roomId = e.data.chat_room_uuid;
      if (!roomsRef.current?.some((c) => c.id === roomId)) {
        // A room we don't have yet (someone just started it): fetch the list again.
        send({ type: "get_chats" });
        return;
      }
      setRooms((l) =>
        sortConversations(
          (l ?? []).map((c) => {
            if (c.id !== roomId) return c;
            const unread = roomId === activeRef.current ? 0 : (myUnread(e.read_count, meId) ?? (msg.from === "them" ? c.unread + 1 : c.unread));
            return { ...c, lastMessage: msg, updatedAt: msg.createdAt, unread };
          }),
        ),
      );
    } else if (e.type === "user_status_changed") {
      const patch = (c: Conversation) => (c.peer.userId === e.user_id ? { ...c, online: e.is_active, lastSeen: e.last_seen ?? c.lastSeen } : c);
      setRooms((l) => l && l.map(patch));
      setRequests((l) => l.map(patch));
    }
  });

  useChatSocket<RequestEvent>("/ws/message-requests/", (e, send) => {
    if (e.type === "message_requests" && "data" in e) {
      setRequests(e.data.filter((r) => r.status === "pending").map(requestToConversation).filter((c): c is Conversation => !!c));
    } else if (e.type !== "error") {
      // new_message_request, message_request_update, request_accepted/rejected: reload the list.
      send({ action: "get_pending_requests" });
    }
  });

  // Open a conversation with ?user= when we don't have one yet.
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (!target || !rooms || targetRoom || requests.some(matchesTarget) || started.current === target) return;
    started.current = target;
    (async () => {
      let userId = /^\d+$/.test(target) ? Number(target) : undefined;
      if (userId === undefined) {
        const users = await dispatch(api.endpoints.searchUsers.initiate(target)).unwrap().catch(() => []);
        userId = users.find((u) => u.username === target)?.id;
      }
      if (userId === undefined) return setNotice("We couldn't find that person.");
      if (userId === meId) return;
      try {
        const res = await startChat(userId).unwrap();
        setSelectedId(res.chat_room_uuid);
        list.send({ type: "get_chats" });
      } catch (err) {
        setNotice(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't start the conversation."));
      }
    })();
    // matchesTarget only depends on target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, rooms, targetRoom, requests, dispatch, startChat, meId, list.send]);

  const shown = view === "inbox" ? (rooms ?? []) : requests;
  const q = query.trim().toLowerCase();
  const filtered = q
    ? shown.filter((c) => c.peer.name.toLowerCase().includes(q) || c.peer.username.toLowerCase().includes(q) || c.lastMessage?.text?.toLowerCase().includes(q))
    : shown;
  const selected = shown.find((c) => c.id === activeId) ?? null;

  const select = (id: string) => {
    setSelectedId(id);
    setNotice(undefined);
    setRooms((l) => l && l.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  };

  const switchView = (v: View) => {
    setView(v);
    setQuery("");
    setSelectedId(null);
  };

  const drop = (id: string) => {
    setRooms((l) => l && l.filter((c) => c.id !== id));
    setRequests((l) => {
      const rest = l.filter((c) => c.id !== id);
      if (view === "requests" && rest.length === 0) setView("inbox");
      return rest;
    });
    setSelectedId(null);
  };

  const fail = (err: unknown, fallback: string) => setNotice(errorMessage(err as Parameters<typeof errorMessage>[0], fallback));

  const remove = async (c: Conversation) => {
    if (!window.confirm(c.requestId ? `Delete the message request from ${c.peer.name}?` : `Delete your conversation with ${c.peer.name}? This deletes it for both of you.`)) return;
    try {
      await deleteChat(c.roomId).unwrap();
      drop(c.id);
    } catch (err) {
      fail(err, "Couldn't delete the conversation.");
    }
  };

  const block = async (c: Conversation) => {
    if (!window.confirm(`Block ${c.peer.name}? They won't be able to message you.`)) return;
    try {
      await blockUser(c.peer.userId).unwrap();
      if (c.requestId) {
        // Blocking ends the request; drop its empty conversation too.
        await deleteChat(c.roomId).unwrap().catch(() => undefined);
        drop(c.id);
      } else {
        setRooms((l) => l && l.map((x) => (x.peer.userId === c.peer.userId ? { ...x, blockedByMe: true } : x)));
      }
    } catch (err) {
      fail(err, "Couldn't block this person.");
    }
  };

  const unblock = async (c: Conversation) => {
    try {
      await unblockUser(c.peer.userId).unwrap();
      setRooms((l) => l && l.map((x) => (x.peer.userId === c.peer.userId ? { ...x, blockedByMe: false } : x)));
    } catch (err) {
      fail(err, "Couldn't unblock this person.");
    }
  };

  const accept = async (c: Conversation) => {
    if (!c.requestId) return;
    try {
      await acceptRequest(c.requestId).unwrap();
      setRequests((l) => l.filter((r) => r.id !== c.id));
      setView("inbox");
      setSelectedId(c.id);
      list.send({ type: "get_chats" }); // the server also pushes a refreshed list
    } catch (err) {
      fail(err, "Couldn't accept the request.");
    }
  };

  // Presence seen inside an open room (e.g. before the list socket reports it).
  const onPresence = useCallback((userId: number, online: boolean, lastSeen?: string | null) => {
    const patch = (c: Conversation) => (c.peer.userId === userId ? { ...c, online, lastSeen: lastSeen ?? c.lastSeen } : c);
    setRooms((l) => l && l.map(patch));
  }, []);

  return (
    <div className={frame}>
      <aside className={`w-full shrink-0 flex-col border-r border-gray-100 md:flex md:w-72 lg:w-80 ${selected ? "hidden" : "flex"}`}>
        {view === "inbox" ? (
          <div className="border-b border-gray-100 p-3">
            <label className="relative block">
              <span className="sr-only">Search messages</span>
              <svg className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search messages..."
                className="w-full rounded-lg bg-gray-100 py-2 pl-8 pr-3 text-xs outline-none placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>
        ) : (
          <div className="flex items-center gap-3 border-b border-gray-100 px-3 py-3">
            <button type="button" onClick={() => switchView("inbox")} aria-label="Back to messages" className="rounded p-1 text-gray-700 hover:bg-gray-100">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <h2 className="text-sm font-semibold text-gray-900">All Messages Request</h2>
          </div>
        )}

        {notice && (
          <p role="alert" className="flex items-start justify-between gap-2 bg-red-50 px-4 py-2 text-[11px] text-red-600">
            {notice}
            <button type="button" onClick={() => setNotice(undefined)} aria-label="Dismiss" className="font-semibold">×</button>
          </p>
        )}
        {list.status === "closed" && <p className="bg-amber-50 px-4 py-1.5 text-[11px] text-amber-700">Reconnecting…</p>}

        <div className="flex-1 overflow-y-auto">
          {view === "inbox" && requests.length > 0 && !q && (
            <button type="button" onClick={() => switchView("requests")} className="flex w-full items-center gap-3 px-4 py-3 text-left text-xs text-gray-800 hover:bg-gray-50">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              {requests.length} message request{requests.length === 1 ? "" : "s"}
            </button>
          )}
          {rooms === null && view === "inbox" ? (
            <ul aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3">
                  <span className="h-9 w-9 animate-pulse rounded-full bg-gray-100" />
                  <span className="flex-1 space-y-2"><span className="block h-3 w-1/2 animate-pulse rounded bg-gray-100" /><span className="block h-2.5 w-3/4 animate-pulse rounded bg-gray-100" /></span>
                </li>
              ))}
            </ul>
          ) : (
            <ConversationList
              items={filtered}
              selectedId={activeId}
              onSelect={select}
              empty={q ? "No conversations found." : view === "inbox" ? "No messages yet. Start a conversation from someone's profile." : "No message requests."}
            />
          )}
        </div>
      </aside>

      {selected ? (
        <ChatPanel
          key={selected.id}
          meId={meId}
          conversation={selected}
          isRequest={view === "requests"}
          accepting={accepting}
          onBack={() => setSelectedId(null)}
          onAccept={() => accept(selected)}
          onDelete={() => remove(selected)}
          onBlock={() => block(selected)}
          onUnblock={() => unblock(selected)}
          onPresence={onPresence}
        />
      ) : (
        <div className="hidden flex-1 items-center justify-center text-sm text-gray-500 md:flex">Select a conversation to start chatting</div>
      )}
    </div>
  );
}
