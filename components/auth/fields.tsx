"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftIcon, CheckCircleIcon, EyeIcon, EyeOffIcon, LockIcon } from "./icons";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  required?: boolean;
  error?: string;
  icon?: ReactNode;
  valid?: boolean;
};

const inputBase =
  "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

export function TextField({ label, required, error, icon, valid, id, className, ...rest }: FieldProps) {
  const inputId = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-gray-800">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-500">{icon}</span>}
        <input
          id={inputId}
          aria-invalid={!!error}
          className={`${inputBase} ${icon ? "pl-9" : ""} ${valid ? "pr-9" : ""} ${error ? "border-red-400" : "border-gray-200"}`}
          {...rest}
        />
        {valid && (
          <span className="absolute inset-y-0 right-3 flex items-center text-green-500">
            <CheckCircleIcon />
          </span>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function PasswordField({ label, required, error, id, className, ...rest }: Omit<FieldProps, "icon" | "valid">) {
  const [show, setShow] = useState(false);
  const inputId = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-gray-800">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-500">
          <LockIcon />
        </span>
        <input
          id={inputId}
          type={show ? "text" : "password"}
          aria-invalid={!!error}
          className={`${inputBase} pl-9 pr-10 ${error ? "border-red-400" : "border-gray-200"}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700"
        >
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function SubmitButton({ children, loading }: { children: ReactNode; loading?: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="brand-gradient w-full rounded-lg py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}

export function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-500 hover:bg-indigo-100"
    >
      <ArrowLeftIcon /> Back
    </Link>
  );
}

