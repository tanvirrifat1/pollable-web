import type { Metadata } from "next";
import { AccountSettings } from "./AccountSettings";

export const metadata: Metadata = { title: "Account · Settings · Pollable" };

export default function AccountSettingsPage() {
  return <AccountSettings />;
}
