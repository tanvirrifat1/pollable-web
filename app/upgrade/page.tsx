import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/app/PageHeader";
import { UpgradePlans } from "./UpgradePlans";

export const metadata: Metadata = { title: "Upgrade to Premium · Pollable" };

export default function UpgradePage() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-200">
      <PageHeader title="Upgrade to Premium" className="border-white/50 bg-white/30 backdrop-blur" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <div className="text-center">
          <span className="brand-gradient inline-flex h-12 w-12 items-center justify-center rounded-xl text-white shadow">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
              <path d="M3 7l4.5 4L12 5l4.5 6L21 7l-2 12H5L3 7Z" />
            </svg>
          </span>
          <h2 className="mt-5 text-3xl font-bold text-gray-900 sm:text-4xl">Unlock Premium Features</h2>
          <p className="mt-2 text-sm text-gray-600">Get advanced insights, boost credits, and priority support</p>
        </div>
        {/* Reads ?cancelled from the URL, so it renders inside Suspense. */}
        <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-2xl bg-white/60" />}>
          <UpgradePlans />
        </Suspense>
      </main>
    </div>
  );
}
