import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCenteredLayout } from "@/components/auth/AuthSplitLayout";
import { Logo } from "@/components/auth/Logo";
import { VerifyOtpForm } from "./VerifyOtpForm";

export const metadata: Metadata = { title: "OTP Verification · Pollable" };

export default function VerifyOtpPage() {
  return (
    <AuthCenteredLayout>
      <Suspense fallback={<Logo className="mt-12 justify-center" />}>
        <VerifyOtpForm />
      </Suspense>
    </AuthCenteredLayout>
  );
}
