import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { LoginForm, StatusBanner } from "./LoginForm";

export const metadata: Metadata = { title: "Sign In · Pollable" };

export default function LoginPage() {
  return (
    <AuthSplitLayout>
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
        <p className="mt-1 text-sm text-gray-500">Sign in to your account</p>
      </div>
      <Suspense fallback={null}>
        <StatusBanner />
      </Suspense>
      <LoginForm />
    </AuthSplitLayout>
  );
}
