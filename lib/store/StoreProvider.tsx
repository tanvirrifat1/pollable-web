"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { readSavedToken, sessionRestored } from "./authSlice";
import { makeStore } from "./store";

export function StoreProvider({ children }: { children: ReactNode }) {
  // Created once per mount, so the browser keeps a single store across navigations.
  const [store] = useState(makeStore);

  useEffect(() => {
    // The token lives in browser storage, so it can only be read after hydration.
    store.dispatch(sessionRestored(readSavedToken()));
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
