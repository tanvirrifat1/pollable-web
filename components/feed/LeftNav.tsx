"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {d}
  </svg>
);

const items = [
  { href: "/", label: "Home", icon: icon(<><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></>) },
  { href: "/create", label: "Create Poll", icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>) },
  { href: "/my-profile", label: "My Profile", icon: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>) },
  { href: "/saved", label: "Saved Polls", icon: icon(<path d="M6 3h12v18l-6-4-6 4V3Z" />) },
  { href: "/messages", label: "Messages", icon: icon(<path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-6.2A8 8 0 1 1 21 12Z" />) },
];

/**
 * The current path only highlights the active link. Pages with a dynamic param (e.g. /poll/[id])
 * can't know it while prerendering, so the bar renders without a highlight until it's read.
 */
export function LeftNav() {
  return (
    <Suspense fallback={<LeftNavBar pathname={null} />}>
      <LeftNavWithPath />
    </Suspense>
  );
}

function LeftNavWithPath() {
  return <LeftNavBar pathname={usePathname()} />;
}

function LeftNavBar({ pathname }: { pathname: string | null }) {
  return (
    <aside className="hidden w-56 shrink-0 lg:block">
      <div className="sticky top-22 space-y-4">
        <nav className="space-y-1 text-sm">
          {items.map((it) => {
            const active = pathname === it.href;
            return (
              <Link
                key={it.label}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition ${
                  active ? "brand-gradient text-white shadow-sm" : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                {it.icon}
                {it.label}
              </Link>
            );
          })}
          <div className="my-2 border-t border-gray-100" />
          <Link href="/upgrade" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-gray-700 hover:bg-gray-50">
            {icon(<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /></>)}
            Upgrade
          </Link>
        </nav>

        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-4 text-white">
          <p className="text-sm font-semibold">Upgrade to Premium</p>
          <p className="mt-1 text-xs text-blue-100">Get advanced insights and boost credits</p>
          <Link href="/upgrade" className="mt-3 block rounded-md bg-white py-1.5 text-center text-xs font-semibold text-indigo-600 hover:bg-blue-50">
            Upgrade
          </Link>
        </div>
      </div>
    </aside>
  );
}
