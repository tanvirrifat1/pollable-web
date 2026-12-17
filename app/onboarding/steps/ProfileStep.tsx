"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StepActions, StepHeader, fieldClass } from "./ui";

export type ProfileData = { photo: File | null; bio: string };

const BIO_MAX = 150;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export function ProfileStep({
  value,
  currentPhoto,
  onChange,
  onNext,
}: {
  value: ProfileData;
  /** Photo the account already has, shown until a new one is picked. */
  currentPhoto?: string | null;
  onChange: (v: ProfileData) => void;
  onNext: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState<string>();

  const pickPhoto = (file?: File) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError("Use a JPG, PNG, GIF or WebP image");
    if (file.size > MAX_PHOTO_BYTES) return setPhotoError("Max size is 2MB");
    setPhotoError(undefined);
    onChange({ ...value, photo: file });
  };
  const preview = useMemo(() => (value.photo ? URL.createObjectURL(value.photo) : null), [value.photo]);
  const shown = preview ?? currentPhoto ?? null;

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <div>
      <StepHeader title="Complete Your Profile" subtitle="Add a photo and bio to personalize your account" />

      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-blue-50 ring-indigo-200 transition hover:ring-4"
          aria-label="Upload a profile photo"
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview or current photo
            <img src={shown} alt="Profile preview" className="h-full w-full object-cover" />
          ) : (
            <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="url(#cam-grad)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <defs>
                <linearGradient id="cam-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4f8fe8" />
                  <stop offset="1" stopColor="#7c3aed" />
                </linearGradient>
              </defs>
              <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={PHOTO_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            pickPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <p className={`mt-3 text-xs ${photoError ? "text-red-500" : "text-gray-600"}`}>{photoError ?? (shown ? "Click to change photo" : "Click to upload a photo")}</p>
        {value.photo && (
          <button type="button" onClick={() => onChange({ ...value, photo: null })} className="mt-1 text-[11px] text-gray-500 underline hover:text-red-500">
            Remove photo
          </button>
        )}
      </div>

      <div className="mt-6">
        <label htmlFor="bio" className="mb-1.5 block text-sm font-medium text-gray-800">Bio</label>
        <textarea
          id="bio"
          rows={4}
          maxLength={BIO_MAX}
          placeholder="Tell us about yourself..."
          value={value.bio}
          onChange={(e) => onChange({ ...value, bio: e.target.value })}
          className={`${fieldClass} resize-none bg-white`}
        />
        <p className="mt-1 text-right text-xs text-gray-400">{value.bio.length}/{BIO_MAX}</p>
      </div>

      <StepActions onPrimary={onNext} onSkip={onNext} />
    </div>
  );
}
