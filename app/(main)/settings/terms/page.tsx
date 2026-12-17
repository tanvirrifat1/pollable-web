import type { Metadata } from "next";
import { LegalDocument } from "@/components/settings/LegalDocument";

export const metadata: Metadata = { title: "Terms & Conditions · Pollable" };

export default function TermsPage() {
  return <LegalDocument page="terms-conditions" title="Terms & Conditions" />;
}
