/**
 * Backend base URL. Set NEXT_PUBLIC_API_URL in .env.local for other
 * environments (e.g. http://127.0.0.1:8000/api/v1 for the local Django
 * server); the default is the production API.
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://api.pollableapp.com/api/v1").replace(/\/$/, "");

/**
 * WebSocket base (chat). Defaults to the API's origin with ws:// or wss://;
 * set NEXT_PUBLIC_WS_URL when sockets are served from another host.
 */
export const WS_URL = (process.env.NEXT_PUBLIC_WS_URL ?? new URL(API_URL).origin.replace(/^http/, "ws")).replace(/\/$/, "");
