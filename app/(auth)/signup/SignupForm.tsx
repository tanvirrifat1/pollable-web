"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailIcon } from "@/components/auth/icons";
import { PasswordField, SubmitButton, TextField } from "@/components/auth/fields";
import { PhoneField } from "@/components/auth/PhoneField";
import { DEFAULT_COUNTRY_CODE, isValidNational, nationalDigits } from "@/lib/phone";
import { errorMessage, fieldErrors, useRegisterMutation } from "@/lib/store/api";
import { useAppSelector } from "@/lib/store/hooks";
import { useAuthReady } from "@/lib/store/session";

type Errors = Partial<Record<"username" | "firstName" | "lastName" | "phone" | "email" | "password" | "confirm" | "terms" | "form", string>>;

/** Friendlier wording for the backend's default uniqueness messages. */
const humanize = (field: string, msg: string) =>
  /already exists/i.test(msg)
    ? field === "phone"
      ? "An account with this phone number already exists. Sign in instead."
      : field === "username"
        ? "That username is taken"
        : msg
    : msg;

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupForm() {
  const router = useRouter();
  const ready = useAuthReady();
  const signedIn = useAppSelector((st) => !!st.auth.token);
  // Already signed in: there's nothing to sign up for.
  useEffect(() => {
    if (ready && signedIn) router.replace("/");
  }, [ready, signedIn, router]);
  const [form, setForm] = useState({
    username: "",
    firstName: "",
    lastName: "",
    countryCode: DEFAULT_COUNTRY_CODE,
    phone: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [register, { isLoading: loading }] = useRegisterMutation();

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = (): Errors => {
    const e: Errors = {};
    if (!USERNAME_RE.test(form.username)) e.username = "3–20 characters: letters, numbers, _ or .";
    if (!form.firstName.trim()) e.firstName = "First name is required";
    if (!form.lastName.trim()) e.lastName = "Last name is required";
    if (!isValidNational(form.phone)) e.phone = "Enter a valid phone number";
    if (form.email && !EMAIL_RE.test(form.email)) e.email = "Enter a valid email";
    if (form.password.length < 8) e.password = "At least 8 characters";
    if (form.confirm !== form.password) e.confirm = "Passwords do not match";
    if (!terms) e.terms = "You must accept the terms";
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    const phone = `${form.countryCode}${nationalDigits(form.phone)}`;
    try {
      // The backend texts a 6-digit code to this number.
      await register({
        username: form.username.trim(),
        name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        phone,
        email: form.email.trim(),
        password: form.password,
      }).unwrap();
      router.push(`/verify-otp?flow=signup&to=${encodeURIComponent(phone)}`);
    } catch (err) {
      const fields = fieldErrors(err);
      const next: Errors = {};
      if (fields.username) next.username = humanize("username", fields.username);
      if (fields.name) next.firstName = fields.name;
      if (fields.phone) next.phone = humanize("phone", fields.phone);
      if (fields.email) next.email = fields.email;
      if (fields.password) next.password = fields.password;
      if (!Object.keys(next).length) next.form = errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't create your account. Please try again.");
      setErrors(next);
    }
  };

  return (
    <div>
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Get Started</h2>
        <p className="mt-1 text-sm text-gray-500">Create your new account</p>
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.form && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {errors.form}
          </p>
        )}
        <TextField
          label="Username"
          name="username"
          required
          autoComplete="username"
          placeholder="Choose a username"
          value={form.username}
          onChange={set("username")}
          valid={USERNAME_RE.test(form.username)}
          error={errors.username}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="First Name" name="firstName" required autoComplete="given-name" placeholder="Enter first name" value={form.firstName} onChange={set("firstName")} error={errors.firstName} />
          <TextField label="Last Name" name="lastName" required autoComplete="family-name" placeholder="Enter last name" value={form.lastName} onChange={set("lastName")} error={errors.lastName} />
        </div>

        <PhoneField
          required
          countryCode={form.countryCode}
          onCountryCodeChange={(countryCode) => setForm((f) => ({ ...f, countryCode }))}
          phone={form.phone}
          onPhoneChange={(phone) => setForm((f) => ({ ...f, phone }))}
          error={errors.phone}
        />

        <TextField label="Email (Optional)" name="email" type="email" autoComplete="email" placeholder="Enter your email" icon={<MailIcon />} value={form.email} onChange={set("email")} error={errors.email} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField label="Password" name="password" required autoComplete="new-password" placeholder="••••••••" value={form.password} onChange={set("password")} error={errors.password} />
          <PasswordField label="Confirm Password" name="confirm" required autoComplete="new-password" placeholder="••••••••" value={form.confirm} onChange={set("confirm")} error={errors.confirm} />
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="h-4 w-4 rounded accent-indigo-600" />
            <span>
              I agree to the{" "}
              <Link href="/settings/terms" className="font-semibold text-gray-900 underline">Terms &amp; Conditions</Link> and{" "}
              <Link href="/settings/privacy-policy" className="font-semibold text-gray-900 underline">Privacy Policy</Link>
            </span>
          </label>
          {errors.terms && <p className="mt-1 text-xs text-red-500">{errors.terms}</p>}
        </div>

        <div className="pt-2">
          <SubmitButton loading={loading}>Sign Up</SubmitButton>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Do you have an account?{" "}
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">Sign In</Link>
      </p>
    </div>
  );
}
