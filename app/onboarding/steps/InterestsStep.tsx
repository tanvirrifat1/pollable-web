"use client";

import { TopicPicker } from "@/components/settings/TopicPicker";
import { StepActions, StepHeader } from "./ui";

/** Interests are the backend's topics (ids); they shape the home feed. */
export function InterestsStep({ value, onChange, onNext }: { value: number[]; onChange: (v: number[]) => void; onNext: () => void }) {
  return (
    <div>
      <StepHeader title="Choose your interests" subtitle="We'll use these to show you polls you'll enjoy." />
      <TopicPicker value={value} onChange={onChange} />
      {value.length > 0 && <p className="mt-3 text-center text-xs text-gray-500">{value.length} selected</p>}
      <StepActions onPrimary={onNext} onSkip={onNext} />
    </div>
  );
}
