"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ApiProfile } from "@/lib/api/types";
import { ETHNICITY_CHOICES, GENDER_CHOICES, choiceLabel, choiceValue } from "@/lib/profile-options";
import { errorMessage, useCompleteOnboardingMutation, useGetMyInterestsQuery, useUpdateInterestsMutation } from "@/lib/store/api";
import { markOnboarded } from "@/lib/onboarding";
import { useSession } from "@/lib/store/session";
import { DemographicsStep, type Demographics } from "./steps/DemographicsStep";
import { InterestsStep } from "./steps/InterestsStep";
import { NotificationsStep } from "./steps/NotificationsStep";
import { ProfileStep, type ProfileData } from "./steps/ProfileStep";

const TOTAL = 4;

function Progress({ step }: { step: number }) {
  return (
    <div className="mb-8 grid grid-cols-4 gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1}>
      {Array.from({ length: TOTAL }, (_, i) => (
        <span key={i} className={`h-1 rounded-full transition-colors ${i <= step ? "brand-gradient" : "bg-gray-200/70"}`} />
      ))}
    </div>
  );
}

/** Onboarding needs an account: wait for the session, the profile and current interests. */
export function OnboardingFlow() {
  const router = useRouter();
  const { ready, signedIn, me } = useSession();
  const { data: interests, isError } = useGetMyInterestsQuery(undefined, { skip: !signedIn });

  useEffect(() => {
    if (ready && !signedIn) router.replace("/login");
  }, [ready, signedIn, router]);

  if (!me || (!interests && !isError)) return <div className="h-96 animate-pulse rounded-xl bg-gray-50" aria-label="Loading" />;
  return <Flow me={me} initialInterests={interests ?? []} />;
}

function Flow({ me, initialInterests }: { me: ApiProfile; initialInterests: number[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  // Start from what the account already has, so going through it again doesn't wipe anything.
  const [demographics, setDemographics] = useState<Demographics>({
    birthDate: me.date_of_birth ?? "",
    gender: choiceLabel(GENDER_CHOICES, me.gender),
    ethnicity: choiceLabel(ETHNICITY_CHOICES, me.ethnicity),
  });
  const [interests, setInterests] = useState<number[]>(initialInterests);
  const [profile, setProfile] = useState<ProfileData>({ photo: null, bio: me.biodata ?? "" });
  const [error, setError] = useState<string>();

  const [saveInterests, { isLoading: savingInterests }] = useUpdateInterestsMutation();
  const [onboard, { isLoading: onboarding }] = useCompleteOnboardingMutation();
  const submitting = savingInterests || onboarding;

  /** The answers as multipart/form-data (the photo is a file); empty answers are left out. */
  const buildPayload = () => {
    const data = new FormData();
    if (demographics.birthDate) data.append("date_of_birth", demographics.birthDate);
    const gender = choiceValue(GENDER_CHOICES, demographics.gender);
    if (gender) data.append("gender", gender);
    const ethnicity = choiceValue(ETHNICITY_CHOICES, demographics.ethnicity);
    if (ethnicity) data.append("ethnicity", ethnicity);
    if (profile.bio.trim() !== (me.biodata ?? "")) data.append("biodata", profile.bio.trim());
    if (profile.photo) data.append("image", profile.photo);
    return data;
  };

  const finish = async () => {
    if (submitting) return;
    setError(undefined);
    try {
      const changed = interests.length !== initialInterests.length || interests.some((id) => !initialInterests.includes(id));
      // The API needs at least one topic; an empty pick keeps the old interests.
      if (changed && interests.length) await saveInterests(interests).unwrap();
      await onboard(buildPayload()).unwrap();
      markOnboarded(me.id);
      router.replace("/"); // replace so Back doesn't return to onboarding
    } catch (e) {
      setError(errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't save your answers. Please try again."));
    }
  };

  const next = () => {
    setError(undefined);
    if (step < TOTAL - 1) setStep((s) => s + 1);
    else void finish();
  };

  return (
    <div>
      <Progress step={step} />
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-xs text-red-600">
          {error}
        </p>
      )}
      {step === 0 && <DemographicsStep value={demographics} onChange={setDemographics} onNext={next} />}
      {step === 1 && <InterestsStep value={interests} onChange={setInterests} onNext={next} />}
      {step === 2 && <ProfileStep value={profile} currentPhoto={me.full_image} onChange={setProfile} onNext={next} />}
      {step === 3 && <NotificationsStep onNext={next} submitting={submitting} />}
      {step > 0 && (
        <button type="button" onClick={() => setStep((s) => s - 1)} disabled={submitting} className="mt-3 block w-full text-center text-xs text-gray-500 hover:text-gray-800">
          ← Back
        </button>
      )}
    </div>
  );
}
