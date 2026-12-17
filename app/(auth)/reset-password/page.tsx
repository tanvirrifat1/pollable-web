"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthCenteredLayout } from "@/components/auth/AuthSplitLayout";
import { Logo } from "@/components/auth/Logo";
import { BackLink, PasswordField, SubmitButton } from "@/components/auth/fields";
import { clearPendingReset, usePendingReset } from "@/lib/password-reset";
import { errorMessage, useResetPasswordMutation } from "@/lib/store/api";

export default function ResetPasswordPage() {
  const router = useRouter();
  const pending = usePendingReset();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!pending) return;
    const e: typeof errors = {};
    if (password.length < 8) e.password = "At least 8 characters";
    if (confirm !== password) e.confirm = "Passwords do not match";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      await resetPassword({ phone: pending.phone, reset_secret: pending.secret, new_password: password }).unwrap();
      clearPendingReset();
      router.replace("/login?reset=1");
    } catch (err) {
      setErrors({ form: errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't reset your password. Please try again.") });
    }
  };

  return (
    <AuthCenteredLayout>
      <BackLink href="/login" />
      <Logo className="mt-4 justify-center" />
      <h1 className="mt-6 text-center text-2xl font-bold text-gray-900">Set a password</h1>
      {pending === null ? (
        <div className="mt-6 text-center text-sm text-gray-600">
          <p>This reset link has expired or was already used.</p>
          <Link href="/forgot-password" className="mt-3 inline-block font-medium text-indigo-600 hover:underline">Send a new code</Link>
        </div>
      ) : (
        <>
          <p className="mx-auto mt-2 max-w-xs text-center text-sm text-gray-500">Choose a new password for your account.</p>
          <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
            {errors.form && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                {errors.form}{" "}
                {/invalid|expired/i.test(errors.form) && <Link href="/forgot-password" className="font-medium underline">Start over</Link>}
              </p>
            )}
            <PasswordField label="Create Password" name="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
            <PasswordField label="Re-enter Password" name="confirm" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
            <div className="pt-2">
              <SubmitButton loading={isLoading || pending === ""}>Set password</SubmitButton>
            </div>
          </form>
        </>
      )}
    </AuthCenteredLayout>
  );
}
