"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { Field, GradientButton, SavedNote, SelectInput, fieldClass } from "@/components/app/form";
import type { ApiProfile } from "@/lib/api/types";
import { hueFor } from "@/lib/poll-adapter";
import { ETHNICITIES, ETHNICITY_CHOICES, GENDERS, GENDER_CHOICES, choiceLabel, choiceValue } from "@/lib/profile-options";
import { errorMessage, useUpdateProfileMutation } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

const BIO_MAX = 120;
const NAME_MAX = 100; // the API's limit
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/gif"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Form = { bio: string; fullName: string; email: string; ethnicity: string; birthDate: string; gender: string };

const fromProfile = (p: ApiProfile): Form => ({
  bio: p.biodata ?? "",
  fullName: p.name ?? "",
  email: p.email ?? "",
  ethnicity: choiceLabel(ETHNICITY_CHOICES, p.ethnicity),
  birthDate: p.date_of_birth ?? "",
  gender: choiceLabel(GENDER_CHOICES, p.gender),
});

export function ProfileForm() {
  const { ready, signedIn, me } = useSession();
  if (ready && !signedIn)
    return (
      <p className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to edit your profile.
      </p>
    );
  if (!me) return <div className="h-96 animate-pulse rounded-xl bg-gray-50" aria-label="Loading profile" />;
  // Re-mount when another profile loads so the form starts from the saved values.
  return <ProfileFormInner key={me.id} profile={me} />;
}

function ProfileFormInner({ profile }: { profile: ApiProfile }) {
  const [updateProfile, { isLoading: saving }] = useUpdateProfileMutation();
  const [form, setForm] = useState<Form>(() => fromProfile(profile));
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const pickPhoto = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ""; // allow picking the same file again
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setErrors((e) => ({ ...e, photo: "Use a JPG, PNG or GIF" }));
    if (file.size > MAX_PHOTO_BYTES) return setErrors((e) => ({ ...e, photo: "Max size is 2MB" }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });
    setSaved(false);
    setPhoto(file);
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required";
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) e.email = "Enter a valid email";
    if (form.birthDate && new Date(form.birthDate) > new Date()) e.birthDate = "Birth date can't be in the future";
    setErrors(e);
    if (Object.keys(e).length) return;

    // Only send what changed; the API keeps every field that is left out.
    const initial = fromProfile(profile);
    const body = new FormData();
    if (form.fullName.trim() !== initial.fullName) body.append("name", form.fullName.trim());
    if (form.bio.trim() !== initial.bio) body.append("biodata", form.bio.trim());
    if (form.email.trim() !== initial.email) body.append("email", form.email.trim());
    if (form.birthDate && form.birthDate !== initial.birthDate) body.append("date_of_birth", form.birthDate);
    if (form.gender && form.gender !== initial.gender) body.append("gender", choiceValue(GENDER_CHOICES, form.gender));
    if (form.ethnicity && form.ethnicity !== initial.ethnicity) body.append("ethnicity", choiceValue(ETHNICITY_CHOICES, form.ethnicity));
    if (photo) body.append("image", photo);
    if (![...body.keys()].length) {
      setSaved(true);
      return;
    }

    try {
      await updateProfile(body).unwrap();
      setPhoto(null);
      setSaved(true);
    } catch (err) {
      setErrors({ form: errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't save your profile") });
    }
  };

  const name = form.fullName || profile.username;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="flex flex-col items-center">
        <Avatar name={name} hue={hueFor(profile.username)} src={preview ?? profile.full_image ?? profile.image} size="lg" />
        <button type="button" onClick={() => fileRef.current?.click()} className="mt-4 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50">
          Change Photo
        </button>
        <input ref={fileRef} type="file" accept={PHOTO_TYPES.join(",")} className="hidden" onChange={(e) => pickPhoto(e.target.files?.[0])} aria-label="Profile photo" />
        <p className={`mt-2 text-xs ${errors.photo ? "text-red-500" : "text-gray-500"}`}>
          {errors.photo ?? (photo ? "New photo selected. Save to apply it." : "JPG, PNG or GIF. Max size 2MB.")}
        </p>
      </div>

      <Field label="Bio" htmlFor="bio">
        <textarea id="bio" rows={2} maxLength={BIO_MAX} value={form.bio} onChange={set("bio")} placeholder="Tell people a little about yourself" className={`${fieldClass} resize-none`} />
        <p className="mt-1 text-right text-xs text-gray-400">{form.bio.length}/{BIO_MAX}</p>
      </Field>

      <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
        <Field label="Username" htmlFor="username">
          <input id="username" value={profile.username} readOnly aria-describedby="username-note" className={`${fieldClass} cursor-not-allowed text-gray-500`} />
          <p id="username-note" className="mt-1 text-[11px] text-gray-500">Your username can&apos;t be changed.</p>
        </Field>
        <Field label="Full Name" htmlFor="fullName" error={errors.fullName}>
          <input id="fullName" autoComplete="name" maxLength={NAME_MAX} value={form.fullName} onChange={set("fullName")} className={fieldClass} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" className={fieldClass} />
        </Field>
        <Field label="Phone Number" htmlFor="phone">
          <input id="phone" type="tel" value={profile.phone} readOnly aria-describedby="phone-note" className={`${fieldClass} cursor-not-allowed text-gray-500`} />
          <p id="phone-note" className="mt-1 text-[11px] text-gray-500">Your phone number is used to sign in and can&apos;t be changed here.</p>
        </Field>
        <Field label="Ethnicity" htmlFor="ethnicity">
          <SelectInput id="ethnicity" options={ETHNICITIES} value={form.ethnicity} onChange={set("ethnicity")} />
        </Field>
        <Field label="Birth Date" htmlFor="birthDate" error={errors.birthDate}>
          <input id="birthDate" type="date" max={new Date().toISOString().slice(0, 10)} value={form.birthDate} onChange={set("birthDate")} className={fieldClass} />
        </Field>
        <Field label="Gender" htmlFor="gender">
          <SelectInput id="gender" options={GENDERS} value={form.gender} onChange={set("gender")} />
        </Field>
      </div>

      {errors.form && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{errors.form}</p>}
      <div className="flex items-center gap-3">
        <GradientButton type="submit" loading={saving}>{saving ? "Saving…" : "Save Changes"}</GradientButton>
        <SavedNote show={saved} />
      </div>
    </form>
  );
}
