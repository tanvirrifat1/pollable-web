"use client";

export function Toggle({ checked, onChange, label, size = "md" }: { checked: boolean; onChange: (v: boolean) => void; label: string; size?: "sm" | "md" }) {
  const track = size === "md" ? "h-6 w-11" : "h-5 w-9";
  const knob = size === "md" ? "h-5 w-5" : "h-4 w-4";
  const on = size === "md" ? "left-[22px]" : "left-[18px]";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative shrink-0 rounded-full transition ${track} ${checked ? "brand-gradient" : "bg-gray-300"}`}
    >
      <span className={`absolute top-0.5 rounded-full bg-white shadow transition-all ${knob} ${checked ? on : "left-0.5"}`} />
    </button>
  );
}
