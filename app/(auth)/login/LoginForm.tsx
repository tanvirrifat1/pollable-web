"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PhoneField } from "@/components/auth/PhoneField";
import { PasswordField, SubmitButton } from "@/components/auth/fields";
import { hasOnboarded } from "@/lib/onboarding";
import { DEFAULT_COUNTRY_CODE, isValidNational, nationalDigits } from "@/lib/phone";
import { api, errorMessage, useLoginMutation, useResendOtpMutation } from "@/lib/store/api";
import { loggedIn, saveToken } from "@/lib/store/authSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";

export function StatusBanner() {
  const params = useSearchParams();
  const msg = params.get("reset")
    ? "Your password has been updated. Please sign in."
    : params.get("deleted")
      ? "Your account has been scheduled for deletion. We're sorry to see you go."
      : null;
  if (!msg) return null;
  return <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{msg}</div>;
}

export function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [login] = useLoginMutation();
  const [resendOtp, { isLoading: sendingCode }] = useResendOtpMutation();
  const ready = useAppSelector((s) => s.auth.ready);
  const signedIn = useAppSelector((s) => !!s.auth.token);
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string; form?: string }>({});
  const [unverified, setUnverified] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Already signed in (e.g. a bookmarked /login): go to the feed. Skipped while a
  // sign-in is in flight, since onSubmit picks the destination itself.
  useEffect(() => {
    if (ready && signedIn && !loading) router.replace("/");
  }, [ready, signedIn, loading, router]);

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: typeof errors = {};
    if (!isValidNational(phone)) e.phone = phone.trim() ? "Enter a valid phone number" : "Enter your phone number";
    if (!password) e.password = "Enter your password";
    setErrors(e);
    setUnverified(null);
    if (Object.keys(e).length) return;
    setLoading(true);
    const to = `${countryCode}${nationalDigits(phone)}`;
    try {
      const { access } = await login({ phone: to, password }).unwrap();
      saveToken(access, remember);
      // Drop anything cached while signed out, so every query reloads as this user.
      dispatch(api.util.resetApiState());
      dispatch(loggedIn(access));
      // Someone who verified but closed the tab before onboarding picks up there,
      // but only once: finishing or skipping it is remembered (lib/onboarding).
      let next = "/";
      try {
        const me = await dispatch(api.endpoints.getMe.initiate()).unwrap();
        if (!me.date_of_birth && !me.gender && !hasOnboarded(me.id)) next = "/onboarding";
      } catch {}
      router.replace(next);
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 403) setUnverified(to);
      setErrors({
        form:
          status === 401
            ? "Wrong phone number or password."
            : status === 403
              ? "Your phone number isn't verified yet."
              : errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't sign in. Please try again."),
      });
      setLoading(false);
    }
  };

  const verifyNow = async () => {
    if (!unverified) return;
    try {
      await resendOtp(unverified).unwrap();
      router.push(`/verify-otp?flow=signup&to=${encodeURIComponent(unverified)}`);
    } catch (err) {
      setErrors({ form: errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't send the code. Please try again.") });
    }
  };

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.form && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errors.form}
            {unverified && (
              <button type="button" onClick={verifyNow} disabled={sendingCode} className="ml-1 font-semibold underline disabled:opacity-60">
                {sendingCode ? "Sending code…" : "Verify now"}
              </button>
            )}
          </div>
        )}
        <PhoneField countryCode={countryCode} onCountryCodeChange={setCountryCode} phone={phone} onPhoneChange={setPhone} error={errors.phone} />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-gray-600">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
            Remember me
          </label>
          <Link href="/forgot-password" className="font-medium text-indigo-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        <div className="pt-2">
          <SubmitButton loading={loading}>Sign In</SubmitButton>
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-medium text-indigo-600 hover:underline">Sign Up</Link>
      </p>
    </div>
  );
}
