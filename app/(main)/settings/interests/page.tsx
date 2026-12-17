import type { Metadata } from "next";
import { InterestsForm } from "./InterestsForm";

export const metadata: Metadata = { title: "Interests · Settings · Pollable" };

export default function InterestsPage() {
  return <InterestsForm />;
}
