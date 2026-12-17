import type { Metadata } from "next";
import { ChangePasswordForm } from "./ChangePasswordForm";

export const metadata: Metadata = { title: "Change Password · Settings · Pollable" };

export default function ChangePasswordPage() {
  return <ChangePasswordForm />;
}
