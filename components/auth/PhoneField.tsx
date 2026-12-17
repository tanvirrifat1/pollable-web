"use client";

import { useEffect, useRef, useState } from "react";
import { COUNTRY_CODES, splitInternational } from "@/lib/phone";

type Props = {
  countryCode: string;
  onCountryCodeChange: (code: string) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  error?: string;
  required?: boolean;
};

function Flag({ iso }: { iso: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://flagcdn.com/w40/${iso}.png`}
      alt=""
      width={20}
      height={14}
      className="h-3.5 w-5 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"
    />
  );
}

/** Flag dropdown for the calling code plus the national number, as one bordered field. */
export function PhoneField({ countryCode, onCountryCodeChange, phone, onPhoneChange, error, required }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = COUNTRY_CODES.find((c) => c.code === countryCode) ?? COUNTRY_CODES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div>
      <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-gray-800">
        Phone Number{required && <span className="text-red-500">*</span>}
      </label>
      <div ref={wrapRef} className="relative">
        <div
          className={`flex overflow-hidden rounded-lg border bg-white focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 ${error ? "border-red-400" : "border-gray-200"}`}
        >
          <button
            type="button"
            aria-label={`Country code ${selected.name} ${selected.code}`}
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex shrink-0 items-center gap-1 border-r border-gray-200 bg-white px-3 outline-none hover:bg-gray-50"
          >
            <Flag iso={selected.iso} />
            <svg width="8" height="8" viewBox="0 0 10 6" aria-hidden className={`text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}>
              <path d="M0 0h10L5 6z" fill="currentColor" />
            </svg>
          </button>
          <input
            ref={inputRef}
            id="phone"
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder={selected.placeholder}
            value={phone}
            onChange={(e) => {
              // A full number with its calling code moves the code into the picker.
              const split = splitInternational(e.target.value);
              if (split) {
                onCountryCodeChange(split.code);
                onPhoneChange(split.national);
              } else {
                onPhoneChange(e.target.value);
              }
            }}
            aria-invalid={!!error}
            aria-describedby={error ? "phone-error" : undefined}
            className="w-full bg-transparent px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
          />
        </div>

        {open && (
          <ul
            role="listbox"
            aria-label="Country code"
            className="absolute left-0 z-20 mt-1 max-h-64 w-72 overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
          >
            {COUNTRY_CODES.map((c) => (
              <li key={c.code} role="option" aria-selected={c.code === selected.code}>
                <button
                  type="button"
                  onClick={() => {
                    onCountryCodeChange(c.code);
                    setOpen(false);
                    inputRef.current?.focus();
                  }}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-gray-50 ${c.code === selected.code ? "bg-indigo-50" : ""}`}
                >
                  <Flag iso={c.iso} />
                  <span className="flex-1 truncate text-gray-800">{c.name}</span>
                  <span className="text-gray-500">{c.code}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && <p id="phone-error" className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
