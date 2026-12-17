"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/app/form";
import { Toggle } from "@/components/app/Toggle";
import { api, errorMessage, useDeleteAccountMutation, useGetSettingsQuery, useUpdatePrivacyMutation, useUpdateSettingsMutation } from "@/lib/store/api";
import { clearSavedToken, loggedOut } from "@/lib/store/authSlice";
import { useAppDispatch } from "@/lib/store/hooks";
import { useSession } from "@/lib/store/session";

const DELETE_REASONS = ["I don't use Pollable anymore", "I have privacy concerns", "I get too many notifications", "I found a better app", "Other"];

export function AccountSettings() {
  const { ready, signedIn, me } = useSession();
  const { data: settings, isLoading: settingsLoading, isError: settingsError } = useGetSettingsQuery(undefined, { skip: !signedIn });
  const [updateSettings] = useUpdateSettingsMutation();
  const [notifError, setNotifError] = useState<string | null>(null);
  const [updatePrivacy, { isLoading: privacySaving }] = useUpdatePrivacyMutation();
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (ready && !signedIn)
    return (
      <p className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to manage your account.
      </p>
    );

  const toggleNotifications = async (v: boolean) => {
    setNotifError(null);
    try {
      await updateSettings({ notification_on: v }).unwrap();
    } catch (e) {
      setNotifError(errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't update notifications"));
    }
  };

  const togglePrivate = async (v: boolean) => {
    setPrivacyError(null);
    try {
      await updatePrivacy(v).unwrap();
    } catch (e) {
      setPrivacyError(errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't update your privacy"));
    }
  };

  const isPremium = !!me?.is_premium;

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-gray-200 p-4">
        <h1 className="text-sm font-semibold text-gray-900">Subscription</h1>
        <div className="mt-5 flex items-center justify-between gap-4 rounded-lg bg-gray-50 px-4 py-3">
          {me ? (
            <div>
              <p className="text-sm font-semibold text-gray-900">{isPremium ? "Premium Plan" : "Free Plan"}</p>
              <p className="text-xs text-gray-600">{isPremium ? "Advanced insights and boost credits" : "Basic features and analytics"}</p>
            </div>
          ) : (
            <div className="h-9 w-40 animate-pulse rounded bg-gray-200" />
          )}
          {me && !isPremium && (
            <Link href="/upgrade" className="brand-gradient shrink-0 rounded-md px-3 py-2 text-xs font-semibold text-white">
              Upgrade to Premium
            </Link>
          )}
        </div>
      </section>

      <section className="rounded-lg bg-gray-50 px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">Notification Settings</p>
            <p className="text-xs text-gray-600">General Notification</p>
          </div>
          {settingsLoading || !settings ? (
            settingsError ? <span className="text-xs text-red-600">Couldn&apos;t load</span> : <span className="h-6 w-11 animate-pulse rounded-full bg-gray-200" />
          ) : (
            <Toggle checked={settings.notification_on} onChange={toggleNotifications} label="General notifications" />
          )}
        </div>
        {notifError && <p role="alert" className="mt-2 text-xs text-red-600">{notifError}</p>}
      </section>

      <section className="rounded-lg bg-gray-50 px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">Private Account</p>
            <p className="text-xs text-gray-600">
              {me?.is_private
                ? "Only followers you approve can see your polls, followers and following."
                : "Anyone can see your polls and follow you. Turn on to approve followers first."}
            </p>
          </div>
          {me ? (
            <span className={privacySaving ? "pointer-events-none opacity-60" : undefined}>
              <Toggle checked={me.is_private} onChange={togglePrivate} label="Private account" />
            </span>
          ) : (
            <span className="h-6 w-11 animate-pulse rounded-full bg-gray-200" />
          )}
        </div>
        {privacyError && <p role="alert" className="mt-2 text-xs text-red-600">{privacyError}</p>}
      </section>

      <section className="flex items-center justify-between gap-4 rounded-lg bg-gray-50 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">Delete Account</p>
          <p className="text-xs text-gray-600">Delete your account permanently?</p>
        </div>
        <button type="button" onClick={() => setConfirmOpen(true)} className="rounded-md border border-red-400 px-4 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50">
          Delete
        </button>
      </section>

      <DeleteAccountDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </div>
  );
}

function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [deleteAccount, { isLoading: deleting }] = useDeleteAccountMutation();
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState(DELETE_REASONS[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const reset = () => {
    setPassword("");
    setReason(DELETE_REASONS[0]);
    setDetails("");
    setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setError("Enter your password to confirm");
    setError(null);
    try {
      await deleteAccount({ password, reason: reason === "Other" && details.trim() ? details.trim() : reason }).unwrap();
      // The account is deactivated: sign out everywhere in this browser.
      clearSavedToken();
      dispatch(loggedOut());
      dispatch(api.util.resetApiState());
      router.replace("/login?deleted=1");
    } catch (err) {
      setError(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't delete your account"));
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={() => {
        onClose();
        reset();
      }}
      className="m-auto w-full max-w-sm rounded-xl p-0 backdrop:bg-black/40"
    >
      <form onSubmit={submit} className="p-5">
        <h2 className="text-base font-semibold text-gray-900">Delete your account?</h2>
        <p className="mt-2 text-sm text-gray-600">
          Your account will be deactivated right away and then permanently removed with your profile, polls and votes. This can&apos;t be undone.
        </p>
        <label htmlFor="delete-reason" className="mt-4 block text-xs font-medium text-gray-800">Why are you leaving?</label>
        <select
          id="delete-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
        >
          {DELETE_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {reason === "Other" && (
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Tell us more (optional)"
            aria-label="Reason details"
            className="mt-2 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
          />
        )}
        <label htmlFor="delete-password" className="mt-4 block text-xs font-medium text-gray-800">Enter your password to confirm</label>
        <div className="mt-1.5">
          <PasswordInput id="delete-password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!error} />
        </div>
        {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100">
            Cancel
          </button>
          <button type="submit" disabled={!password || deleting} className="rounded-md bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50">
            {deleting ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
