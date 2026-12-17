"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Poll } from "@/lib/types";
import { errorMessage, useDeletePollMutation, useReportPollMutation, useToggleBookmarkMutation } from "@/lib/store/api";
import { pollHidden } from "@/lib/store/feedUiSlice";
import { useAppDispatch } from "@/lib/store/hooks";
import { useRequireAuth } from "@/lib/store/session";

export function PollMenu({ poll, isMine }: { poll: Poll; isMine: boolean }) {
  const pollId = poll.id;
  const remote = poll.remote;
  const router = useRouter();
  const dispatch = useAppDispatch();
  const requireAuth = useRequireAuth();
  const [toggleBookmark] = useToggleBookmarkMutation();
  const [reportPoll] = useReportPollMutation();
  const [deletePoll] = useDeletePollMutation();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const saved = !!remote?.saved;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };
  const failed = (e: unknown) => flash(errorMessage(e as Parameters<typeof errorMessage>[0]));

  const hide = () => remote && dispatch(pollHidden(remote.id));

  const save = () => {
    if (!remote || !requireAuth()) return;
    toggleBookmark(remote.id)
      .unwrap()
      .then(() => flash(saved ? "Removed from saved" : "Saved"), failed);
  };

  const remove = async () => {
    if (!window.confirm("Delete this poll? This can't be undone.")) return;
    if (!remote) return;
    try {
      await deletePoll(remote.id).unwrap();
    } catch (e) {
      return failed(e);
    }
    if (window.location.pathname.startsWith("/poll/")) router.push("/");
  };

  const report = () => {
    if (!remote || !requireAuth()) return;
    const reason = window.prompt("Why are you reporting this poll?")?.trim();
    if (!reason) return;
    reportPoll({ pollId: remote.id, reason })
      .unwrap()
      .then(() => {
        flash("Thanks, we'll review it");
        setTimeout(hide, 1200);
      }, failed);
  };

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-gray-700 hover:bg-gray-50";

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="More options" aria-haspopup="menu" aria-expanded={open} className="rounded p-1 text-gray-500 hover:bg-black/5">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" />
        </svg>
      </button>
      {toast && <span role="status" className="absolute right-0 top-8 z-20 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-[11px] text-white">{toast}</span>}
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-gray-100 bg-white py-1 shadow-lg">
          <button role="menuitem" type="button" className={item} onClick={run(save)}>
            {saved ? "Unsave poll" : "Save poll"}
          </button>
          <Link role="menuitem" href={`/poll/${pollId}`} className={item} onClick={() => setOpen(false)}>Open poll</Link>
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={run(async () => {
              await navigator.clipboard?.writeText(`${window.location.origin}/poll/${pollId}`).catch(() => {});
              flash("Link copied");
            })}
          >
            Copy link
          </button>
          {isMine ? (
            <>
            {remote && (
              <Link role="menuitem" href={`/create?edit=${remote.id}`} className={item} onClick={() => setOpen(false)}>Edit poll</Link>
            )}
            <button
              role="menuitem"
              type="button"
              className={`${item} text-red-600`}
              onClick={run(remove)}
            >
              Delete poll
            </button>
            </>
          ) : (
            <>
              <button role="menuitem" type="button" className={item} onClick={run(hide)}>Not interested</button>
              <button
                role="menuitem"
                type="button"
                className={`${item} text-red-600`}
                onClick={run(report)}
              >
                Report poll
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
