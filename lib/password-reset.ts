import { useSyncExternalStore } from "react";

/** sessionStorage key for the phone + one-time secret between the code and new-password steps. */
export const RESET_KEY = "pollable.passwordReset";

export type PendingReset = { phone: string; secret: string };

const noopSubscribe = () => () => {};
const read = () => sessionStorage.getItem(RESET_KEY);

/** The pending reset ("" while rendering on the server, null when there is none). */
export function usePendingReset(): PendingReset | null | "" {
  const raw = useSyncExternalStore(noopSubscribe, read, () => "");
  if (raw === "") return "";
  try {
    const v = raw ? (JSON.parse(raw) as PendingReset) : null;
    return v?.phone && v.secret ? v : null;
  } catch {
    return null;
  }
}

export const clearPendingReset = () => sessionStorage.removeItem(RESET_KEY);
