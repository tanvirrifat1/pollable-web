"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { errorMessage, useConfirmCheckoutMutation } from "@/lib/store/api";
import { useAuthReady, useSession } from "@/lib/store/session";

type State = { kind: "loading" } | { kind: "done" } | { kind: "pending"; text: string } | { kind: "error"; text: string };

/** Stripe sends the user here after paying; confirm the session so Premium turns on right away. */
export function CheckoutResult() {
  const params = useSearchParams();
  const sessionId = params.get("session_id") ?? "";
  const ready = useAuthReady();
  const { signedIn } = useSession();
  const [confirm] = useConfirmCheckoutMutation();
  const [result, setResult] = useState<{ attempt: number; state: State } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const started = useRef(-1);

  // Problems we can tell without asking the server.
  const precheck: State | null = !ready
    ? { kind: "loading" }
    : !signedIn
      ? { kind: "error", text: "Sign in to finish activating Premium." }
      : !sessionId.startsWith("cs_")
        ? { kind: "error", text: "This link isn't valid." }
        : null;

  const canConfirm = precheck === null;
  useEffect(() => {
    if (!canConfirm || started.current === attempt) return;
    started.current = attempt;
    confirm(sessionId)
      .unwrap()
      .then((r) =>
        setResult({
          attempt,
          state:
            r.status === "activated" || r.status === "already_active" || r.is_premium
              ? { kind: "done" }
              : { kind: "pending", text: "We couldn't confirm a payment for this checkout. If you were charged, Premium will turn on shortly." },
        }),
      )
      .catch((e) => setResult({ attempt, state: { kind: "error", text: errorMessage(e, "We couldn't confirm your payment yet.") } }));
  }, [canConfirm, attempt, sessionId, confirm]);

  const state: State = precheck ?? (result?.attempt === attempt ? result.state : { kind: "loading" });

  return (
    <section className="rounded-2xl bg-white p-8 text-center shadow-sm">
      {state.kind === "loading" ? (
        <>
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-500" aria-hidden />
          <p className="mt-4 text-sm text-gray-700">Confirming your payment…</p>
        </>
      ) : state.kind === "done" ? (
        <>
          <span className="brand-gradient mx-auto flex h-12 w-12 items-center justify-center rounded-full text-xl text-white">★</span>
          <h1 className="mt-4 text-xl font-bold text-gray-900">You&apos;re Premium!</h1>
          <p className="mt-2 text-sm text-gray-600">Payment received. Enjoy demographic insights, no ads and more.</p>
          <Link href="/" className="brand-gradient mt-6 inline-block rounded-md px-5 py-2 text-xs font-semibold text-white">Back to Home</Link>
        </>
      ) : (
        <>
          <h1 className="text-lg font-semibold text-gray-900">{state.kind === "pending" ? "Payment not confirmed" : "Something went wrong"}</h1>
          <p className="mt-2 text-sm text-gray-600">{state.text}</p>
          <div className="mt-6 flex justify-center gap-3">
            {!signedIn && state.kind === "error" ? (
              <Link href="/login" className="brand-gradient rounded-md px-4 py-2 text-xs font-semibold text-white">Sign in</Link>
            ) : (
              <button type="button" onClick={() => setAttempt((n) => n + 1)} className="brand-gradient rounded-md px-4 py-2 text-xs font-semibold text-white">
                Try again
              </button>
            )}
            <Link href="/upgrade" className="rounded-md border border-gray-200 px-4 py-2 text-xs font-medium text-gray-800 hover:bg-gray-50">Back to plans</Link>
          </div>
        </>
      )}
    </section>
  );
}
