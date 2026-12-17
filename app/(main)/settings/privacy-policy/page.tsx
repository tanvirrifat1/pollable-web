import type { Metadata } from "next";
import { LegalDocument } from "@/components/settings/LegalDocument";

export const metadata: Metadata = { title: "Privacy Policy · Pollable" };

export default function PrivacyPolicyPage() {
  return <LegalDocument page="privacy-policy" title="Privacy Policy" />;
}
