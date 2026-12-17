import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "./SearchResults";

export const metadata: Metadata = { title: "Search · Pollable" };

export default function SearchPage() {
  return (
    <main className="max-w-2xl">
      <h1 className="sr-only">Search</h1>
      <Suspense fallback={<div className="h-10 rounded-lg bg-gray-100" />}>
        <SearchResults />
      </Suspense>
    </main>
  );
}
