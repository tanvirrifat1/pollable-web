"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Field, GradientButton, PasswordInput, SavedNote } from "@/components/app/form";
import { errorMessage, useChangePasswordMutation } from "@/lib/store/api";
import { useRequireAuth } from "@/lib/store/session";

const empty = { current: "", next: "", confirm: "" };

export function ChangePasswordForm() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<typeof empty> & { form?: string }>({});
  const [changePassword, { isLoading: saving }] = useChangePasswordMutation();
  const requireAuth = useRequireAuth();
  const [saved, setSaved] = useState(false);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Partial<typeof empty> = {};
    if (!form.current) e.current = "Enter your current password";
    if (form.next.length < 8) e.next = "At least 8 characters";
    else if (form.next === form.current) e.next = "New password must be different";
    if (form.confirm !== form.next) e.confirm = "Passwords do not match";
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!requireAuth()) return;
    try {
      await changePassword({ old_password: form.current, new_password: form.next }).unwrap();
      setForm(empty);
      setSaved(true);
    } catch (err) {
      const msg = errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't update your password");
      // Show "Old password is incorrect" next to the field it is about.
      setErrors(/old password/i.test(msg) ? { current: "Current password is incorrect" } : { form: msg });
    }
  };

  return (
    <section className="max-w-md rounded-xl border border-gray-200 p-5">
      <h1 className="text-sm font-semibold text-gray-900">Password &amp; Security</h1>
      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        <Field label="Current Password" htmlFor="current" error={errors.current}>
          <PasswordInput id="current" autoComplete="current-password" value={form.current} onChange={set("current")} invalid={!!errors.current} />
        </Field>
        <Field label="New Password" htmlFor="next" error={errors.next}>
          <PasswordInput id="next" autoComplete="new-password" value={form.next} onChange={set("next")} invalid={!!errors.next} />
        </Field>
        <Field label="Confirm New Password" htmlFor="confirm" error={errors.confirm}>
          <PasswordInput id="confirm" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} invalid={!!errors.confirm} />
        </Field>
        <p className="-mt-1 text-right text-xs">
          <Link href="/forgot-password" className="font-medium text-indigo-600 hover:underline">Forgot your current password?</Link>
        </p>
        {errors.form && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{errors.form}</p>}
        <div className="flex items-center gap-3 pt-1">
          <GradientButton type="submit" loading={saving}>Update Password</GradientButton>
          <SavedNote show={saved}>Password updated</SavedNote>
        </div>
      </form>
    </section>
  );
}
