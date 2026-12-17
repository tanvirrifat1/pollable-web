"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { api, useGetMeQuery } from "./api";
import { clearSavedToken, loggedOut } from "./authSlice";
import { useAppDispatch, useAppSelector } from "./hooks";

const noopSubscribe = () => () => {};

/**
 * True once the saved session has been read in the browser. It stays false while React
 * hydrates (streamed parts of the page can hydrate after the session was restored), so the
 * first client render always matches the server HTML.
 */
export function useAuthReady() {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const ready = useAppSelector((s) => s.auth.ready);
  return hydrated && ready;
}

/** Auth state plus the signed-in user's profile (null when signed out). */
export function useSession() {
  const token = useAppSelector((s) => s.auth.token);
  const ready = useAuthReady();
  const { data: me } = useGetMeQuery(undefined, { skip: !token });
  // `me` waits for `ready` too, so a part that hydrates late still matches the server HTML.
  return { ready, signedIn: !!token, me: token && ready ? (me ?? null) : null };
}

export function useLogout() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  return useCallback(() => {
    clearSavedToken();
    dispatch(loggedOut());
    dispatch(api.util.resetApiState());
    router.push("/login");
  }, [dispatch, router]);
}

/** Returns a guard that sends signed-out users to the login page; true when signed in. */
export function useRequireAuth() {
  const token = useAppSelector((s) => s.auth.token);
  const router = useRouter();
  return useCallback(() => {
    if (token) return true;
    router.push("/login");
    return false;
  }, [token, router]);
}
