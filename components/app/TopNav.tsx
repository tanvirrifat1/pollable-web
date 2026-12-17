"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/auth/Logo";
import { useLiveNotifications } from "@/lib/notifications";
import { hueFor } from "@/lib/poll-adapter";
import { useGetUnreadNotificationCountQuery } from "@/lib/store/api";
import { useLogout, useSession } from "@/lib/store/session";
import { Avatar } from "./Avatar";

export function TopNav() {
  const router = useRouter();
  const { ready, signedIn, me } = useSession();
  const logout = useLogout();
  // Unread count for the bell, refreshed live when a notification arrives.
  useLiveNotifications();
  const { data: unread = 0 } = useGetUnreadNotificationCountQuery(undefined, { skip: !ready || !signedIn });
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Pollable home">
          <Logo />
        </Link>

        <form
          role="search"
          className="mx-auto hidden w-full max-w-md md:block"
          onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
            router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
          }}
        >
          <label className="relative block">
            <span className="sr-only">Search</span>
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              name="q"
              placeholder="Search polls, topics, or people..."
              className="w-full rounded-lg bg-gray-100/80 py-2 pl-9 pr-3 text-sm outline-none placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-4 md:ml-0">
          <Link href="/search" className="text-gray-700 hover:text-gray-900 md:hidden" aria-label="Search">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>
          <Link href="/notifications" className="relative text-gray-700 hover:text-gray-900" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
            </svg>
            {ready && signedIn && unread > 0 && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />}
          </Link>

          {ready && !signedIn ? (
            <Link href="/login" className="brand-gradient rounded-md px-3 py-1.5 text-xs font-semibold text-white">Sign in</Link>
          ) : (
          <div ref={menuRef} className="relative">
            <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-1">
              {me ? <Avatar name={me.name || me.username} hue={hueFor(me.username)} src={me.image} /> : <span className="h-9 w-9 animate-pulse rounded-full bg-gray-200" />}
              <svg className="h-4 w-4 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {open && (
              <div role="menu" className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-gray-100 bg-white py-1 text-sm shadow-lg">
                <div className="border-b border-gray-100 px-3 py-2">
                  <p className="truncate font-semibold text-gray-900">{me ? me.name || me.username : "…"}</p>
                  {me && <p className="truncate text-xs text-gray-500">@{me.username}</p>}
                </div>
                <Link role="menuitem" href="/my-profile" onClick={() => setOpen(false)} className="block px-3 py-2 text-gray-700 hover:bg-gray-50">My Profile</Link>
                <Link role="menuitem" href="/settings/profile" onClick={() => setOpen(false)} className="block px-3 py-2 text-gray-700 hover:bg-gray-50">Settings</Link>
                {me && !me.is_premium && (
                  <Link role="menuitem" href="/upgrade" onClick={() => setOpen(false)} className="block px-3 py-2 font-medium text-indigo-600 hover:bg-gray-50">Upgrade to Premium</Link>
                )}
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                  className="block w-full border-t border-gray-100 px-3 py-2 text-left text-red-600 hover:bg-gray-50"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </header>
  );
}
