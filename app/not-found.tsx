import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/auth/Logo";

export const metadata: Metadata = { title: "Page not found · Pollable" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-6 text-center">
      <Logo className="mb-8" />
      <p className="bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-6xl font-bold text-transparent">404</p>
      <h1 className="mt-3 text-xl font-bold text-gray-900">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-gray-500">The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
      <Link href="/" className="brand-gradient mt-6 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95">
        Back to Home
      </Link>
    </main>
  );
}
