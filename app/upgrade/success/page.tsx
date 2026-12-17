import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/app/PageHeader";
import { CheckoutResult } from "./CheckoutResult";

export const metadata: Metadata = { title: "Payment · Pollable" };

export default function UpgradeSuccessPage() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-200">
      <PageHeader title="Upgrade to Premium" className="border-white/50 bg-white/30 backdrop-blur" />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16">
        <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-white/60" />}>
          <CheckoutResult />
        </Suspense>
      </main>
    </div>
  );
}
