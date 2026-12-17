"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthCenteredLayout } from "@/components/auth/AuthSplitLayout";
import { Logo } from "@/components/auth/Logo";
import { BackLink, SubmitButton } from "@/components/auth/fields";
import { PhoneField } from "@/components/auth/PhoneField";
import { DEFAULT_COUNTRY_CODE, isValidNational, nationalDigits } from "@/lib/phone";
import { errorMessage, useRequestPasswordResetMutation } from "@/lib/store/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string>();
  const [requestReset, { isLoading }] = useRequestPasswordResetMutation();

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!isValidNational(phone)) return setError("Enter a valid phone number");
    setError(undefined);
    const to = `${countryCode}${nationalDigits(phone)}`;
    try {
      // Accounts sign in with their phone, so the reset code is texted there.
      await requestReset(to).unwrap();
      router.push(`/verify-otp?flow=reset&to=${encodeURIComponent(to)}`);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(status === 404 ? "No account uses this phone number." : errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't send the code. Please try again."));
    }
  };

  return (
    <AuthCenteredLayout>
      <BackLink href="/login" />
      <Logo className="mt-4 justify-center" />
      <h1 className="mt-6 text-center text-2xl font-bold text-gray-900">Forgot your password?</h1>
      <p className="mx-auto mt-2 max-w-xs text-center text-sm text-gray-500">
        Don&apos;t worry, happens to all of us. Enter the phone number on your account and we&apos;ll text you a code to reset your password.
      </p>
      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-6">
        <PhoneField countryCode={countryCode} onCountryCodeChange={setCountryCode} phone={phone} onPhoneChange={setPhone} error={error} />
        <SubmitButton loading={isLoading}>Send OTP</SubmitButton>
      </form>
    </AuthCenteredLayout>
  );
}
