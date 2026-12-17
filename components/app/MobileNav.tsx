"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const svg = (d: ReactNode) => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {d}
  </svg>
);

const items = [
  { href: "/", label: "Home", icon: svg(<><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></>) },
  { href: "/saved", label: "Saved", icon: svg(<path d="M6 3h12v18l-6-4-6 4V3Z" />) },
  { href: "/create", label: "Create", icon: svg(<path d="M12 5v14M5 12h14" />), primary: true },
  { href: "/messages", label: "Messages", icon: svg(<path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-6.2A8 8 0 1 1 21 12Z" />) },
  { href: "/my-profile", label: "Profile", icon: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>) },
];

/** Bottom tab bar for small screens, where the left navigation is hidden. */
/**
 * The current path only highlights the active link. Pages with a dynamic param (e.g. /poll/[id])
 * can't know it while prerendering, so the bar renders without a highlight until it's read.
 */
export function MobileNav() {
  return (
    <Suspense fallback={<MobileNavBar pathname={null} />}>
      <MobileNavWithPath />
    </Suspense>
  );
}

function MobileNavWithPath() {
  return <MobileNavBar pathname={usePathname()} />;
}

function MobileNavBar({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-md items-center justify-around px-2">
        {items.map((it) => {
          const active = pathname === it.href;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 px-2 py-2 text-[10px] ${active ? "text-indigo-600" : "text-gray-500"}`}
              >
                {it.primary ? <span className="brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-white shadow">{it.icon}</span> : it.icon}
                {!it.primary && it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
