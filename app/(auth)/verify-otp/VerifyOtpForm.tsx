"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/auth/Logo";
import { OtpInput } from "@/components/auth/OtpInput";
import { BackLink, SubmitButton } from "@/components/auth/fields";
import { RESET_KEY } from "@/lib/password-reset";
import { api, errorMessage, useRequestPasswordResetMutation, useResendOtpMutation, useVerifyAccountMutation, useVerifyResetCodeMutation } from "@/lib/store/api";
import { loggedIn, saveToken } from "@/lib/store/authSlice";
import { useAppDispatch } from "@/lib/store/hooks";

/** Twilio Verify sends 6-digit codes (same as the app). */
const LENGTH = 6;
const RESEND_SECONDS = 120;

export function VerifyOtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const flowParam = params.get("flow");
  const flow = flowParam === "reset" ? "reset" : "signup";
  const to = params.get("to") ?? "";

  const [code, setCode] = useState<string[]>(Array(LENGTH).fill(""));
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [loading, setLoading] = useState(false);
  const dispatch = useAppDispatch();
  const [verifyAccount] = useVerifyAccountMutation();
  const [resendOtp, { isLoading: resendingSignup }] = useResendOtpMutation();
  const [verifyResetCode] = useVerifyResetCodeMutation();
  const [requestReset, { isLoading: resendingReset }] = useRequestPasswordResetMutation();
  const resending = resendingSignup || resendingReset;

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  const resend = async () => {
    if (seconds > 0 || resending) return;
    setError(undefined);
    setNotice(undefined);
    try {
      await (flow === "signup" ? resendOtp(to) : requestReset(to)).unwrap();
    } catch (err) {
      setError(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't send a new code."));
      return;
    }
    setCode(Array(LENGTH).fill(""));
    setNotice("A new code is on its way.");
    setSeconds(RESEND_SECONDS);
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (code.join("").length !== LENGTH) {
      setError(`Enter the ${LENGTH}-digit code`);
      return;
    }
    setError(undefined);
    setNotice(undefined);
    setLoading(true);
    if (flow === "signup") {
      try {
        // Verifying activates the account and signs it in.
        const { access } = await verifyAccount({ phone: to, otp: code.join("") }).unwrap();
        saveToken(access, false);
        dispatch(api.util.resetApiState());
        dispatch(loggedIn(access));
      } catch (err) {
        setLoading(false);
        setCode(Array(LENGTH).fill(""));
        setError(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't verify the code."));
        return;
      }
    } else {
      try {
        // The code buys a one-time secret for setting the new password. Keep it out of the URL.
        const secret = await verifyResetCode({ phone: to, otp: code.join("") }).unwrap();
        sessionStorage.setItem(RESET_KEY, JSON.stringify({ phone: to, secret }));
      } catch (err) {
        setLoading(false);
        setCode(Array(LENGTH).fill(""));
        setError(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't verify the code."));
        return;
      }
    }
    // New accounts fill in onboarding once, right after verification.
    router.replace(flow === "reset" ? "/reset-password" : "/onboarding");
  };

  if (!to)
    return (
      <div className="text-center">
        <Logo className="justify-center" />
        <h1 className="mt-6 text-2xl font-bold text-gray-900">OTP Verification</h1>
        <p className="mt-3 text-sm text-gray-600">This link is missing the phone number to verify.</p>
        <Link href={flow === "reset" ? "/forgot-password" : "/signup"} className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline">
          Start again
        </Link>
      </div>
    );

  return (
    <div>
      <BackLink href={flow === "reset" ? "/forgot-password" : "/signup"} />
      <Logo className="mt-4 justify-center" />
      <h1 className="mt-6 text-center text-2xl font-bold text-gray-900">OTP Verification</h1>
      <p className="mt-2 text-center text-sm text-gray-500">
        Enter the code sent to{" "}
        <span className="font-medium text-gray-700">{to || "your phone"}</span>
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8">
        <p className="mb-4 text-center text-sm font-semibold text-gray-800">Enter Code</p>
        <OtpInput value={code} onChange={setCode} length={LENGTH} error={!!error} />
        {error && <p role="alert" className="mt-2 text-center text-xs text-red-500">{error}</p>}
        {notice && !error && <p className="mt-2 text-center text-xs text-green-600">{notice}</p>}

        <p className="mt-4 text-center text-xs text-gray-400">
          {mm}:{ss} Sec
        </p>
        <p className="mt-1 text-center text-xs text-gray-500">
          Didn&apos;t receive a code?{" "}
          <button
            type="button"
            onClick={resend}
            disabled={seconds > 0 || resending}
            className="font-semibold text-indigo-600 underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
          >
            Resend
          </button>
        </p>

        <div className="mt-8">
          <SubmitButton loading={loading}>Verify</SubmitButton>
        </div>
      </form>
    </div>
  );
}
