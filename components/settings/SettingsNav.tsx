"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/settings/profile", label: "Profile" },
  { href: "/settings/account", label: "Account" },
  { href: "/settings/interests", label: "Interests" },
  { href: "/settings/password", label: "Change Password" },
  { href: "/settings/blocked-users", label: "Blocked Users" },
  { href: "/settings/privacy-policy", label: "Privacy Policy" },
  { href: "/settings/terms", label: "Terms & Conditions" },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <aside className="w-full shrink-0 rounded-xl bg-gray-50 p-4 md:w-56 md:self-start md:pb-24 lg:w-64">
      <Link href="/" className="mb-4 inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs text-gray-800 hover:bg-gray-100">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M19 12H5M11 18l-6-6 6-6" />
        </svg>
        Back
      </Link>
      <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {links.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center justify-between rounded-lg px-2 py-2.5 text-sm transition hover:bg-gray-100 ${
                active ? "font-semibold text-gray-900" : "text-gray-600"
              }`}
            >
              {label}
              <svg className="ml-3 hidden h-4 w-4 md:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                <path d="m9 6 6 6-6 6" />
              </svg>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
