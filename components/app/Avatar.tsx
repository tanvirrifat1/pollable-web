"use client";

import { useState } from "react";

const sizes = { sm: "h-8 w-8 text-xs", md: "h-9 w-9 text-sm", lg: "h-24 w-24 text-2xl" };

/** Initials avatar; swap for <Image> once user photos come from the API. */
export function Avatar({
  name,
  hue = 220,
  src,
  size = "md",
  className = "",
}: {
  name: string;
  hue?: number;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}) {
  // Fall back to initials when the photo can't be loaded.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!src && failedSrc !== src;
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white ${sizes[size]} ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 60%), hsl(${(hue + 40) % 360} 70% 45%))` }}
      aria-hidden={!showImage}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob/remote preview
        <img src={src} alt={name} onError={() => setFailedSrc(src)} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}
