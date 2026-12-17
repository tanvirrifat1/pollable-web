import type { Metadata } from "next";
import { OnboardingFlow } from "./OnboardingFlow";

export const metadata: Metadata = { title: "Get Set Up · Pollable" };

export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <OnboardingFlow />
      </div>
    </main>
  );
}
