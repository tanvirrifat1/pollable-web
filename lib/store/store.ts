import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { api } from "./api";
import auth from "./authSlice";
import feedUi from "./feedUiSlice";

const rootReducer = combineReducers({ auth, feedUi, [api.reducerPath]: api.reducer });

/** A new store per request on the server; the browser keeps one (see StoreProvider). */
export function makeStore() {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
  // Refetch on window focus / reconnect where an endpoint opts in.
  if (typeof window !== "undefined") setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = AppStore["dispatch"];
