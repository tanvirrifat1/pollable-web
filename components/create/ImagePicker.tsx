"use client";

import { useEffect, useMemo, useRef } from "react";

const MAX_BYTES = 5 * 1024 * 1024;

/** Returns an object URL for a File and revokes it when the file changes or the component unmounts. */
export function useObjectUrl(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

export function ImagePicker({
  file,
  src,
  onChange,
  onError,
  label,
  compact,
}: {
  file: File | null;
  /** An image already saved on the server (a draft's), shown until a new file is picked. */
  src?: string | null;
  onChange: (f: File | null) => void;
  onError?: (msg: string) => void;
  label: string;
  compact?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const blobUrl = useObjectUrl(file);
  const url = blobUrl ?? src ?? null;

  const pick = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return onError?.("Choose an image file");
    if (f.size > MAX_BYTES) return onError?.("Images must be 5MB or smaller");
    onChange(f);
  };

  return (
    <div className={`relative shrink-0 ${compact ? "h-9 w-9" : "h-40 w-full"}`}>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        aria-label={url ? `Change ${label}` : `Add ${label}`}
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-400 transition hover:border-indigo-300 hover:text-indigo-500 ${
          url ? "border-solid" : ""
        }`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob or saved draft image
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs">
            <svg className={compact ? "h-4 w-4" : "h-6 w-6"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="9" cy="10" r="2" />
              <path d="m21 16-5-5-9 9" />
            </svg>
            {!compact && "Click to upload an image"}
          </span>
        )}
      </button>
      {url && !compact && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="absolute right-2 top-2 rounded-md bg-black/60 px-2 py-1 text-[11px] text-white hover:bg-black/75"
        >
          Remove
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
