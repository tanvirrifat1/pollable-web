import type { Metadata } from "next";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Profile · Settings · Pollable" };

export default function ProfileSettingsPage() {
  return <ProfileForm />;
}
