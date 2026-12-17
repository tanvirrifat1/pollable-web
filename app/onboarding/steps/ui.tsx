import type { ReactNode } from "react";

export function StepHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 text-center">
      <h1 className="text-xl font-bold text-gray-900">{title}</h1>
      {subtitle && <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">{subtitle}</p>}
    </div>
  );
}

export function StepActions({
  primary = "Continue",
  onPrimary,
  onSkip,
  loading,
}: {
  primary?: ReactNode;
  onPrimary: () => void;
  onSkip: () => void;
  loading?: boolean;
}) {
  return (
    <div className="mt-8 space-y-4">
      <button
        type="button"
        onClick={onPrimary}
        disabled={loading}
        className="brand-gradient w-full rounded-lg py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
      >
        {loading ? "Please wait…" : primary}
      </button>
      <button type="button" onClick={onSkip} className="block w-full text-center text-sm text-gray-700 hover:text-gray-900">
        Skip for now
      </button>
    </div>
  );
}

export { fieldClass } from "@/components/app/form";
