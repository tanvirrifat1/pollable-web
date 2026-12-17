"use client";

import { useMemo } from "react";
import { errorMessage, useGetLegalPageQuery } from "@/lib/store/api";

// Tags kept from the admin's rich text; everything else is unwrapped, scripts and styles are dropped.
const ALLOWED = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "S", "H1", "H2", "H3", "H4", "UL", "OL", "LI", "A", "BLOCKQUOTE", "HR", "SPAN", "DIV", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "INPUT", "BUTTON", "TEMPLATE"]);

/** Keeps formatting tags and safe links only. */
function sanitize(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (node: Element) => {
    for (const child of [...node.children]) {
      if (DROP.has(child.tagName)) {
        child.remove();
        continue;
      }
      walk(child);
      if (!ALLOWED.has(child.tagName)) {
        child.replaceWith(...child.childNodes);
        continue;
      }
      for (const attr of [...child.attributes]) {
        const keep = child.tagName === "A" && attr.name === "href" && /^(https?:|mailto:)/i.test(attr.value.trim());
        if (!keep) child.removeAttribute(attr.name);
      }
      if (child.tagName === "A") {
        child.setAttribute("target", "_blank");
        child.setAttribute("rel", "noopener noreferrer");
      }
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Privacy policy / terms page, written by the admin in the backend (Admin → Pages). */
export function LegalDocument({ page, title }: { page: "privacy-policy" | "terms-conditions"; title: string }) {
  const { data, isLoading, isError, error, refetch } = useGetLegalPageQuery(page);
  const html = useMemo(() => (data?.content ? sanitize(data.content) : ""), [data]);

  return (
    <article className="max-w-3xl">
      <h1 className="text-xl font-bold text-gray-900">{data?.title || title}</h1>
      {isLoading ? (
        <div className="mt-5 space-y-3" aria-label="Loading">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-3 animate-pulse rounded bg-gray-100" style={{ width: `${95 - i * 10}%` }} />)}
        </div>
      ) : isError ? (
        <p className="mt-5 text-sm text-red-600">
          {errorMessage(error, `Couldn't load the ${title.toLowerCase()}`)}{" "}
          <button type="button" onClick={() => refetch()} className="font-medium underline">Try again</button>
        </p>
      ) : !data ? (
        <p className="mt-5 text-sm text-gray-500">The {title.toLowerCase()} hasn&apos;t been published yet. Please check back soon.</p>
      ) : (
        <>
          <p className="mt-2 text-[11px] text-gray-500">Last update: {fmtDate(data.updated_at)}</p>
          <div
            className="mt-5 space-y-4 text-justify text-sm leading-relaxed text-gray-700 [&_a]:text-indigo-600 [&_a]:underline [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-gray-900 [&_h3]:font-semibold [&_h3]:text-gray-900 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
            // Sanitized above: only formatting tags and http(s)/mailto links remain.
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </>
      )}
    </article>
  );
}
