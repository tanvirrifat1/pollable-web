"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Target = { id: string; label: string; href: (url: string, text: string) => string; icon: ReactNode };

const enc = encodeURIComponent;
const TARGETS: Target[] = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: (u, t) => `https://wa.me/?text=${enc(`${t} ${u}`)}`,
    icon: <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500 text-[10px] font-bold text-white">W</span>,
  },
  {
    id: "facebook",
    label: "Facebook",
    href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}`,
    icon: <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">f</span>,
  },
  {
    id: "x",
    label: "X (Twitter)",
    href: (u, t) => `https://x.com/intent/post?text=${enc(t)}&url=${enc(u)}`,
    icon: <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] font-bold text-white">X</span>,
  },
];

export function ShareMenu({ pollId, question, icon, onShared }: { pollId: string; question: string; icon: ReactNode; onShared?: () => void }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const pollUrl = () => `${window.location.origin}/poll/${pollId}`;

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

  const toggle = () => {
    setCanNativeShare(typeof navigator.share === "function");
    setCopied(false);
    setOpen((o) => !o);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pollUrl());
      onShared?.();
      setCopied(true);
      setTimeout(() => setOpen(false), 900);
    } catch {
      window.prompt("Copy this link:", pollUrl());
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: question, text: question, url: pollUrl() });
      onShared?.();
    } catch {
      /* cancelled */
    }
    setOpen(false);
  };

  const item = "flex w-full items-center gap-3 px-3 py-2 text-left text-xs text-gray-700 hover:bg-gray-50";

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-1.5 hover:text-gray-900">
        {icon}
        Share
      </button>
      {open && (
        <div role="menu" className="absolute bottom-full right-0 z-20 mb-2 w-48 overflow-hidden rounded-lg border border-gray-100 bg-white py-1 shadow-lg">
          <button role="menuitem" type="button" onClick={copy} className={item}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-700">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
                <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
              </svg>
            </span>
            {copied ? <span className="font-medium text-green-600">Link copied!</span> : "Copy link"}
          </button>
          {TARGETS.map((t) => (
            <a
              key={t.id}
              role="menuitem"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.open(t.href(pollUrl(), question), "_blank", "noopener,noreferrer,width=600,height=540");
                onShared?.();
                setOpen(false);
              }}
              className={item}
            >
              {t.icon}
              {t.label}
            </a>
          ))}
          {canNativeShare && (
            <button role="menuitem" type="button" onClick={nativeShare} className={`${item} border-t border-gray-100`}>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">⋯</span>
              More options
            </button>
          )}
        </div>
      )}
    </div>
  );
}
