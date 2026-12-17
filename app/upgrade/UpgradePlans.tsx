"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ApiPlan } from "@/lib/api/types";
import { errorMessage, useGetPlansQuery, useGetSubscriptionQuery, useManageSubscriptionMutation, useStartCheckoutMutation } from "@/lib/store/api";
import { useRequireAuth, useSession } from "@/lib/store/session";

type Billing = "monthly" | "yearly";

const FREE_FEATURES = ["Create unlimited polls", "Vote on all polls", "Basic analytics", "Standard visibility", "Comment on polls"];

const Check = () => (
  <svg className="h-4 w-4 shrink-0 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
    <path d="m5 12 5 5 9-10" />
  </svg>
);

const money = (v: string | null | undefined) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const fmt = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

function priceOf(plan: ApiPlan, billing: Billing) {
  return money(billing === "monthly" ? plan.monthly_price : plan.yearly_price) ?? money(plan.price);
}

export function UpgradePlans() {
  const params = useSearchParams();
  const { ready, signedIn, me } = useSession();
  const requireAuth = useRequireAuth();
  const { data: plans, isLoading, isError, error, refetch } = useGetPlansQuery();
  const { data: subscription } = useGetSubscriptionQuery(undefined, { skip: !signedIn });
  const [startCheckout, { isLoading: redirecting }] = useStartCheckoutMutation();
  const [manage, { isLoading: managing }] = useManageSubscriptionMutation();
  const [billing, setBilling] = useState<Billing>("monthly");
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(
    params.get("cancelled") ? { kind: "info", text: "Checkout was cancelled. No charge was made." } : null,
  );

  const plan = plans?.[0]; // the backend offers a single premium plan
  const isPremium = !!me?.is_premium;
  const live = subscription && subscription.status === "premium" && subscription.is_active ? subscription : null;
  const monthly = plan ? priceOf(plan, "monthly") : null;
  const yearly = plan ? priceOf(plan, "yearly") : null;
  const saving = monthly && yearly ? Math.round((1 - yearly / (monthly * 12)) * 100) : 0;
  const price = plan ? priceOf(plan, billing) : null;

  const upgrade = async () => {
    if (!plan || !requireAuth()) return;
    setMessage(null);
    try {
      const url = await startCheckout({ planId: plan.id, billing }).unwrap();
      window.location.assign(url); // Stripe Checkout
    } catch (e) {
      setMessage({ kind: "error", text: errorMessage(e as Parameters<typeof errorMessage>[0], "Couldn't start checkout") });
    }
  };

  const changeRenewal = async (action: "cancel" | "resume") => {
    if (action === "cancel" && !window.confirm("Stop renewing Premium? You keep Premium until the end of the current period.")) return;
    setMessage(null);
    try {
      await manage(action).unwrap();
      setMessage({ kind: "info", text: action === "cancel" ? "Your subscription won't renew. Premium stays active until the period ends." : "Your subscription will renew again." });
    } catch (e) {
      setMessage({ kind: "error", text: errorMessage(e as Parameters<typeof errorMessage>[0]) });
    }
  };

  return (
    <>
      {message && (
        <p role={message.kind === "error" ? "alert" : "status"} className={`mx-auto mt-6 max-w-xl rounded-lg px-4 py-2 text-center text-xs ${message.kind === "error" ? "border border-red-200 bg-red-50 text-red-700" : "border border-indigo-100 bg-white/80 text-indigo-800"}`}>
          {message.text}
        </p>
      )}

      {monthly && yearly && !isPremium && (
        <div className="mt-8 flex justify-center">
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full bg-white/70 p-1 shadow-sm">
            {(["monthly", "yearly"] as const).map((b) => (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={billing === b}
                onClick={() => setBilling(b)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${billing === b ? "brand-gradient text-white shadow" : "text-gray-700 hover:text-gray-900"}`}
              >
                {b === "monthly" ? "Monthly" : "Yearly"}
                {b === "yearly" && saving > 0 && <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${billing === b ? "bg-white/25" : "bg-green-100 text-green-700"}`}>Save {saving}%</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <section className="flex flex-col rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900">Free</h3>
          <p className="mt-5">
            <span className="text-3xl font-bold text-gray-900">$0</span>
            <span className="text-sm text-gray-500"> /{billing === "yearly" ? "year" : "month"}</span>
          </p>
          <ul className="mt-5 flex-1 space-y-3 pb-8 text-xs text-gray-700">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2"><Check />{f}</li>
            ))}
          </ul>
          {ready && !isPremium ? (
            <span className="block rounded-md border border-gray-200 py-2 text-center text-xs font-medium text-gray-800">{signedIn ? "Current Plan" : "Free forever"}</span>
          ) : (
            <span className="block py-2" />
          )}
        </section>

        <section className="flex flex-col rounded-2xl border border-indigo-400 bg-white/90 p-6 shadow-sm">
          {isLoading ? (
            <div className="space-y-3" aria-label="Loading plan">
              <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
              <div className="h-8 w-32 animate-pulse rounded bg-gray-200" />
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-3 w-3/4 animate-pulse rounded bg-gray-100" />)}
            </div>
          ) : isError || !plan ? (
            <div className="text-sm">
              <p className="text-red-600">{isError ? errorMessage(error, "Couldn't load plans") : "No plan is available right now."}</p>
              {isError && <button type="button" onClick={() => refetch()} className="mt-2 text-xs font-medium text-indigo-600 underline">Try again</button>}
            </div>
          ) : (
            <>
              <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900">
                {plan.name}
                {isPremium && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Active</span>}
              </h3>
              <p className="mt-5">
                <span className="text-3xl font-bold text-gray-900">{price ? fmt(price) : "—"}</span>
                <span className="text-sm text-gray-500"> /{billing === "yearly" ? "year" : "month"}</span>
              </p>
              {billing === "yearly" && yearly && <p className="mt-1 text-[11px] text-gray-500">{fmt(Math.round((yearly / 12) * 100) / 100)} per month, billed yearly</p>}
              <ul className="mt-5 flex-1 space-y-3 pb-8 text-xs text-gray-700">
                <li className="flex items-center gap-2"><Check />Everything in Free, plus:</li>
                {plan.descriptions.map((d) => (
                  <li key={d.text} className="flex items-center gap-2"><Check />{d.text}</li>
                ))}
              </ul>

              {isPremium ? (
                <div className="space-y-2 text-center">
                  <span className="block rounded-md border border-gray-200 py-2 text-xs font-medium text-gray-800">Current Plan</span>
                  {live?.end_date && (
                    <p className="text-[11px] text-gray-600">{live.auto_renew ? "Renews" : "Ends"} on {fmtDate(live.end_date)}</p>
                  )}
                  {live?.provider === "stripe" && live.stripe_subscription_id ? (
                    <button
                      type="button"
                      onClick={() => changeRenewal(live.auto_renew ? "cancel" : "resume")}
                      disabled={managing}
                      className="text-[11px] font-medium text-indigo-600 hover:underline disabled:opacity-50"
                    >
                      {managing ? "Updating…" : live.auto_renew ? "Cancel subscription" : "Resume subscription"}
                    </button>
                  ) : live && live.provider !== "stripe" ? (
                    <p className="text-[11px] text-gray-500">Manage this subscription in the {live.provider === "apple" ? "App Store" : "Google Play"}.</p>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={upgrade}
                  disabled={redirecting || !price}
                  className="brand-gradient rounded-md py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                >
                  {redirecting ? "Redirecting to checkout…" : signedIn || !ready ? "Upgrade Now" : "Sign in to upgrade"}
                </button>
              )}
            </>
          )}
        </section>
      </div>
      <p className="mt-6 text-center text-[11px] text-gray-500">
        Payments are processed securely by Stripe. Cancel any time from this page.{" "}
        <Link href="/settings/terms" className="underline">Terms</Link>
      </p>
    </>
  );
}
