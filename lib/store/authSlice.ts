import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const TOKEN_KEY = "pollable.accessToken";

type AuthState = {
  token: string | null;
  /** False until the saved session has been read in the browser. */
  ready: boolean;
};

const initialState: AuthState = { token: null, ready: false };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionRestored(state, action: PayloadAction<string | null>) {
      state.token = action.payload;
      state.ready = true;
    },
    loggedIn(state, action: PayloadAction<string>) {
      state.token = action.payload;
      state.ready = true;
    },
    loggedOut(state) {
      state.token = null;
      state.ready = true;
    },
  },
});

export const { sessionRestored, loggedIn, loggedOut } = authSlice.actions;
export default authSlice.reducer;

// ---- Browser storage. "Remember me" keeps the token across browser restarts
// (localStorage); otherwise it lasts for the tab session (sessionStorage).

export function readSavedToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string, remember: boolean) {
  clearSavedToken();
  (remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token);
}

export function clearSavedToken() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
}
