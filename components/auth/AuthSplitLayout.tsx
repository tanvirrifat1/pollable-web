import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { HeartIcon, TrendIcon, UsersIcon } from "./icons";

const features = [
  { icon: TrendIcon, title: "Trending Topics", desc: "Discover what's popular", tint: "bg-blue-100 text-blue-500" },
  { icon: HeartIcon, title: "Instant Votes", desc: "See results in real-time", tint: "bg-purple-100 text-purple-500" },
  { icon: UsersIcon, title: "Community Driven", desc: "Join millions of voters", tint: "bg-pink-100 text-pink-500" },
];

export function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gray-50/60 lg:flex lg:flex-col lg:justify-center lg:px-16 xl:px-24">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-pink-200/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-indigo-200/50 blur-3xl" />
        <div className="relative max-w-md">
          <Logo className="mb-6" />
          <h1 className="text-4xl font-bold leading-tight text-gray-900 xl:text-5xl">
            Explore the things <span className="block text-blue-600">you love.</span>
          </h1>
          <p className="mt-4 text-sm text-gray-500">
            Create polls, share opinions, and discover what the world thinks.
          </p>
          <ul className="mt-10 space-y-6">
            {features.map(({ icon: Icon, title, desc, tint }) => (
              <li key={title} className="flex items-center gap-3">
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tint}`}>
                  <Icon />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-800">{title}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Logo className="mb-8 justify-center lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}

export function AuthCenteredLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
