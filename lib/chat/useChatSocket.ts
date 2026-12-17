"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WS_URL } from "@/lib/api/config";
import { useAppSelector } from "@/lib/store/hooks";

export type SocketStatus = "connecting" | "open" | "closed";

/** Close code the backend uses for "not signed in / not a member": retrying won't help. */
const UNAUTHORIZED = 4003;

/**
 * Keeps a chat socket (`/ws/chats/`, `/ws/chats/<room>/`, `/ws/message-requests/`) open
 * while mounted, signed in with the saved token, and reconnects with backoff when it
 * drops. The handler also gets `send`, for replies. Every (re)connect makes the server
 * send its initial snapshot again, so callers resync without extra code. Pass `null` as the path to stay disconnected.
 */
export function useChatSocket<T>(path: string | null, onEvent: (event: T, send: (data: object) => boolean) => void) {
  const token = useAppSelector((s) => s.auth.token);
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });
  const socket = useRef<WebSocket | null>(null);
  /** Sends a JSON frame; false when the socket isn't open (nothing was sent). */
  const send = useCallback((data: object) => {
    const ws = socket.current;
    if (ws?.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(data));
    return true;
  }, []);

  // Status is tied to the path it belongs to, so a new path reads as "connecting"
  // without resetting state inside the effect.
  const [state, setState] = useState<{ key: string; status: SocketStatus } | null>(null);
  const key = `${path}|${token}`;

  useEffect(() => {
    if (!path || !token) return;
    let stopped = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      const ws = new WebSocket(`${WS_URL}${path}?token=${encodeURIComponent(token)}`);
      socket.current = ws;
      ws.onopen = () => {
        attempt = 0;
        setState({ key, status: "open" });
      };
      ws.onmessage = (m) => {
        let data: T;
        try {
          data = JSON.parse(m.data);
        } catch {
          return;
        }
        handler.current(data, send);
      };
      ws.onclose = (e) => {
        if (socket.current === ws) socket.current = null;
        if (stopped) return;
        setState({ key, status: "closed" });
        if (e.code === UNAUTHORIZED) return;
        timer = setTimeout(() => {
          setState({ key, status: "connecting" });
          connect();
        }, Math.min(15_000, 1_000 * 2 ** attempt++));
      };
    };
    connect();

    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.current?.close();
      socket.current = null;
    };
  }, [path, token, key, send]);

  const status: SocketStatus = state?.key === key ? state.status : "connecting";
  return { status, send };
}
