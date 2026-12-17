"use client";

import { useGetTopicsQuery } from "@/lib/store/api";
import { topicEmoji } from "@/lib/topics";

/** Grid of the backend's topics; `value` holds the selected topic ids. */
export function TopicPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const { data: topics, isLoading, isError, refetch } = useGetTopicsQuery();
  const toggle = (id: number) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  if (isLoading)
    return (
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" aria-busy="true">
        {Array.from({ length: 8 }, (_, i) => <span key={i} className="h-10 animate-pulse rounded-full bg-blue-50" />)}
      </div>
    );
  if (isError)
    return (
      <p className="text-center text-sm text-red-600">
        Couldn&apos;t load topics. <button type="button" onClick={() => refetch()} className="font-medium underline">Try again</button>
      </p>
    );
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {(topics ?? []).map(({ id, title }) => {
        const selected = value.includes(id);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(id)}
            className={`flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 text-left text-sm transition ${
              selected ? "border-indigo-400 bg-indigo-100 text-indigo-900" : "border-transparent bg-blue-50 text-gray-800 hover:bg-blue-100"
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-base shadow-sm">{topicEmoji(title)}</span>
            <span className="flex-1">{title}</span>
            {selected && (
              <svg className="h-4 w-4 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                <path d="m5 12 5 5 9-10" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
