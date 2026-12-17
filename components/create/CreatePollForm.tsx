"use client";

import { useEffect, useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/app/Avatar";
import { Field, SelectInput, fieldClass } from "@/components/app/form";
import { Toggle } from "@/components/app/Toggle";
import type { ApiPoll, ApiPollInput, ApiUserSummary } from "@/lib/api/types";
import { imageToDataUrl } from "@/lib/image";
import { hueFor } from "@/lib/poll-adapter";
import { errorMessage, useCreatePollMutation, useGetMyDraftsQuery, useGetPollQuery, useGetTopicsQuery, useSearchUsersQuery, useUpdatePollMutation } from "@/lib/store/api";
import { useRequireAuth, useSession } from "@/lib/store/session";
import { topicEmoji } from "@/lib/topics";
import { ImagePicker, useObjectUrl } from "./ImagePicker";

type Format = "text" | "single-image" | "image-per-option";
type Visibility = "everyone" | "following" | "link" | "me";
/** `id` and `imageUrl` are set for options loaded from a saved draft. */
type Option = { key: string; id?: number; text: string; image: File | null; imageUrl: string | null };

const FORMATS: { id: Format; label: string }[] = [
  { id: "text", label: "Only Text Poll" },
  { id: "single-image", label: "Single Image Poll" },
  { id: "image-per-option", label: "Image Per Option" },
];
const VISIBILITY: { id: Visibility; label: string }[] = [
  { id: "everyone", label: "Everyone" },
  { id: "following", label: "Only Following" },
  { id: "link", label: "Link Only" },
  { id: "me", label: "Only me" },
];
/** Duration choices and their length in minutes (what the API stores; 0 = no end date). */
const DURATIONS: Record<string, number> = { "No end date": 0, "1 day": 1440, "3 days": 4320, "7 days": 10080, "30 days": 43200 };
const DURATION_LABELS = Object.keys(DURATIONS);
const PRIVACY: Record<Visibility, ApiPoll["privacy"]> = { everyone: "everyone", following: "only_following", link: "link_only", me: "only_me" };
const QUESTION_MAX = 255; // the API's title limit
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;
const MAX_TOPICS = 3;

let optionSeq = 0;
const newOption = (): Option => ({ key: `o${++optionSeq}`, text: "", image: null, imageUrl: null });

const HASHTAG = /(?<![\w#])#([A-Za-z0-9_]+)/g;
/** Like the app: #hashtags written in the question become the poll's tags and are removed from its title. */
export function parseQuestion(raw: string): { title: string; tags: string[] } {
  const tags = [...new Set([...raw.matchAll(HASHTAG)].map((m) => m[1]))];
  const title = raw.replace(HASHTAG, "").replace(/[ \t]{2,}/g, " ").replace(/\s+([?.!,])/g, "$1").trim();
  return { title, tags };
}

const FORMAT_OF: Record<ApiPoll["poll_type"], Format> = { text_only: "text", single_image: "single-image", multiple_images: "image-per-option" };
const VISIBILITY_OF = Object.fromEntries(Object.entries(PRIVACY).map(([k, v]) => [v, k])) as Record<ApiPoll["privacy"], Visibility>;
const durationLabel = (minutes: number | null) => DURATION_LABELS.find((l) => DURATIONS[l] === (minutes ?? 0)) ?? DURATION_LABELS[0];

/** Form values for a saved draft; its tags go back into the question, as the app does. */
function fromDraft(d: ApiPoll) {
  const options: Option[] = d.options.map((o) => ({ key: `o${++optionSeq}`, id: o.id, text: o.title, image: null, imageUrl: o.image }));
  while (options.length < MIN_OPTIONS) options.push(newOption());
  return {
    format: FORMAT_OF[d.poll_type] ?? "text",
    question: [d.title, ...d.tags.map((t) => `#${t.title}`)].join(" ").trim(),
    options,
    imageUrl: d.image,
    topics: d.topics.map((t) => t.id),
    visibility: VISIBILITY_OF[d.privacy] ?? "everyone",
    duration: durationLabel(d.duration),
    allowComments: d.allow_comment,
    anonymous: d.is_anonymous,
    people: d.tagged_people.map((t): ApiUserSummary => ({ id: t.user, username: t.user_username, name: "", image: null, is_premium: false })),
  };
}

type Errors = Partial<Record<"question" | "options" | "image" | "topics", string>>;

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function CheckChoice({ checked, onSelect, children, name }: { checked: boolean; onSelect: () => void; children: ReactNode; name: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="peer sr-only" />
      <span
        aria-hidden
        className={`flex h-4 w-4 items-center justify-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-200 ${
          checked ? "border-indigo-500 bg-indigo-500 text-white" : "border-gray-400 bg-white"
        }`}
      >
        {checked && (
          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden>
            <path d="m5 12 5 5 9-10" />
          </svg>
        )}
      </span>
      {children}
    </label>
  );
}

function Preview({ question, tags, options, format, image, savedImage, anonymous }: { question: string; tags: string[]; options: Option[]; format: Format; image: File | null; savedImage: string | null; anonymous: boolean }) {
  const blobUrl = useObjectUrl(format === "single-image" ? image : null);
  const imageUrl = format === "single-image" ? blobUrl ?? savedImage : null;
  const { me } = useSession();
  const name = me ? me.name || me.username : "You";
  return (
    <div className="rounded-xl border border-gray-200 p-3">
      <div className="flex items-center gap-2">
        {anonymous ? <Avatar name="Anonymous" size="sm" /> : <Avatar name={name} hue={me ? hueFor(me.username) : 220} src={me?.image} size="sm" />}
        <div>
          <p className="text-xs font-semibold text-gray-900">{anonymous ? "Anonymous" : "You"}</p>
          <p className="text-[11px] text-gray-500">Just now</p>
        </div>
      </div>
      <p className={`mt-3 break-words text-sm font-bold ${question ? "text-gray-900" : "text-gray-900/90"}`}>
        {question || "Your poll question will appear here..."}
      </p>
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {tags.map((t) => <span key={t} className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] text-indigo-600">#{t}</span>)}
        </div>
      )}
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- local blob preview
        <img src={imageUrl} alt="" className="mt-3 aspect-video w-full rounded-lg object-cover" />
      )}
      <ul className={`mt-3 ${format === "image-per-option" ? "grid grid-cols-2 gap-2" : "space-y-2"}`}>
        {options.map((o, i) => (
          <PreviewOption key={o.key} option={o} index={i} withImage={format === "image-per-option"} />
        ))}
      </ul>
    </div>
  );
}

function PreviewOption({ option, index, withImage }: { option: Option; index: number; withImage: boolean }) {
  const blobUrl = useObjectUrl(withImage ? option.image : null);
  const url = withImage ? blobUrl ?? option.imageUrl : null;
  const label = option.text || `Option ${index + 1}`;
  if (withImage) {
    return (
      <li className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        {url && <img src={url} alt="" className="h-full w-full object-cover" />}
        <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-4 text-[11px] text-white">{label}</span>
      </li>
    );
  }
  return <li className={`truncate rounded-lg border border-gray-200 px-3 py-2 text-xs ${option.text ? "text-gray-800" : "text-gray-400"}`}>{label}</li>;
}

/** "Tag People": search users by name/username and pick them (sent to the API by id). */
function TagPeople({ value, onChange }: { value: ApiUserSummary[]; onChange: (v: ApiUserSummary[]) => void }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { me } = useSession();
  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim().replace(/^@/, "")), 300);
    return () => clearTimeout(t);
  }, [input]);
  const { data: results, isFetching } = useSearchUsersQuery(query, { skip: query.length < 2 });
  const choices = (results ?? []).filter((u) => u.id !== me?.id && !value.some((v) => v.id === u.id));
  const pick = (u: ApiUserSummary) => {
    onChange([...value, u]);
    setInput("");
    setQuery("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (choices[0]) pick(choices[0]);
    } else if (e.key === "Backspace" && !input && value.length) onChange(value.slice(0, -1));
    else if (e.key === "Escape") setOpen(false);
  };
  const showList = open && query.length >= 2;
  return (
    <div className="relative mt-4">
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
        <svg className="h-4 w-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="9" cy="8" r="4" />
          <path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6" />
        </svg>
        {value.map((u) => (
          <span key={u.id} className="flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] text-indigo-700">
            {u.name || u.username}
            <button type="button" onClick={() => onChange(value.filter((x) => x.id !== u.id))} aria-label={`Remove ${u.name || u.username}`} className="hover:text-red-500">×</button>
          </span>
        ))}
        <input
          role="combobox"
          aria-expanded={showList}
          aria-controls="tag-people-list"
          aria-label="Tag people"
          placeholder={value.length ? "" : "Tag People"}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
          className="min-w-24 flex-1 bg-transparent text-xs outline-none placeholder:text-gray-700"
        />
      </div>
      {showList && (
        <ul id="tag-people-list" role="listbox" className="absolute inset-x-0 z-20 mt-1 max-h-60 overflow-auto rounded-lg border border-gray-100 bg-white py-1 shadow-lg">
          {isFetching && !choices.length ? (
            <li className="px-3 py-2 text-xs text-gray-400">Searching…</li>
          ) : !choices.length ? (
            <li className="px-3 py-2 text-xs text-gray-400">No people found</li>
          ) : (
            choices.map((u) => (
              <li key={u.id} role="option" aria-selected={false}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(u)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-gray-50">
                  <Avatar name={u.name || u.username} hue={hueFor(u.username)} src={u.image} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-gray-900">{u.name || u.username}</span>
                    <span className="block truncate text-[11px] text-gray-500">@{u.username}</span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/** New poll, `?draft=<id>` to finish a saved draft, or `?edit=<id>` to change a published poll of mine. */
export function CreatePollForm() {
  const params = useSearchParams();
  const draftParam = Number(params.get("draft")) || null;
  const editParam = Number(params.get("edit")) || null;
  const { ready, signedIn } = useSession();
  const { data: drafts, isLoading, isError, refetch } = useGetMyDraftsQuery(undefined, { skip: !signedIn });
  if (editParam) return <EditPublished key={editParam} pollId={editParam} draftCount={drafts?.length ?? 0} />;
  if (!draftParam) return <PollEditor key="new" draftCount={drafts?.length ?? 0} />;
  const draft = drafts?.find((d) => d.id === draftParam);
  if (draft) return <PollEditor key={draft.id} draft={draft} draftCount={drafts?.length ?? 0} />;
  return (
    <div className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
      {ready && !signedIn ? (
        <><Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to open your drafts.</>
      ) : !ready || isLoading ? (
        "Loading draft…"
      ) : isError ? (
        <>Couldn&apos;t load the draft. <button type="button" onClick={() => refetch()} className="font-medium text-indigo-600 underline">Try again</button></>
      ) : (
        <>This draft no longer exists. <Link href="/create/drafts" className="font-medium text-indigo-600">See your drafts</Link></>
      )}
    </div>
  );
}

function EditPublished({ pollId, draftCount }: { pollId: number; draftCount: number }) {
  const { ready, signedIn } = useSession();
  const { data: poll, isLoading, isError, refetch } = useGetPollQuery(pollId);
  if (poll?.is_my_poll) return <PollEditor draft={poll} published draftCount={draftCount} />;
  return (
    <div className="rounded-xl border border-dashed border-gray-200 px-6 py-12 text-center text-sm text-gray-500">
      {ready && !signedIn ? (
        <><Link href="/login" className="font-medium text-indigo-600">Sign in</Link> to edit your poll.</>
      ) : !ready || isLoading ? (
        "Loading poll…"
      ) : isError && !poll ? (
        <>Couldn&apos;t load this poll. <button type="button" onClick={() => refetch()} className="font-medium text-indigo-600 underline">Try again</button></>
      ) : (
        <>You can only edit your own polls. <Link href="/create" className="font-medium text-indigo-600">Create a poll</Link></>
      )}
    </div>
  );
}

/** `draft` pre-fills the form; with `published` it edits a live poll instead (no drafts, saves in place). */
function PollEditor({ draft, published = false, draftCount }: { draft?: ApiPoll; published?: boolean; draftCount: number }) {
  const [initial] = useState(() => (draft ? fromDraft(draft) : null));
  const router = useRouter();
  const uid = useId();
  const requireAuth = useRequireAuth();
  const { data: topicList, isLoading: topicsLoading, isError: topicsError, refetch: refetchTopics } = useGetTopicsQuery();
  const [createPoll] = useCreatePollMutation();
  const [updatePoll] = useUpdatePollMutation();
  const [format, setFormat] = useState<Format>(initial?.format ?? "text");
  const [question, setQuestion] = useState(initial?.question ?? "");
  const [options, setOptions] = useState<Option[]>(() => initial?.options ?? [newOption(), newOption()]);
  const [image, setImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(initial?.imageUrl ?? null);
  const [topics, setTopics] = useState<number[]>(initial?.topics ?? []);
  const [visibility, setVisibility] = useState<Visibility>(initial?.visibility ?? "everyone");
  const [duration, setDuration] = useState(initial?.duration ?? DURATION_LABELS[0]);
  const [allowComments, setAllowComments] = useState(initial?.allowComments ?? true);
  const [anonymous, setAnonymous] = useState(initial?.anonymous ?? false);
  const [people, setPeople] = useState<ApiUserSummary[]>(initial?.people ?? []);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<null | "draft" | "publish">(null);
  const [draftSaved, setDraftSaved] = useState(false);
  /** Set once a draft has been saved here, so later saves / publishing update it instead of creating another. */
  const [draftId, setDraftId] = useState<number | null>(draft?.id ?? null);
  const parsed = parseQuestion(question);

  const touch = () => setDraftSaved(false);
  const updateOption = (key: string, patch: Partial<Option>) => {
    touch();
    setOptions((list) => list.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  };
  const addOption = () => options.length < MAX_OPTIONS && setOptions((l) => [...l, newOption()]);
  const removeOption = (key: string) => options.length > MIN_OPTIONS && setOptions((l) => l.filter((o) => o.key !== key));

  /** Options worth sending; blank ones are left out of drafts. */
  const isFilled = (o: Option) => !!o.text.trim() || (format === "image-per-option" && !!(o.image || o.imageUrl));

  const toggleTopic = (id: number) => {
    touch();
    setTopics((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length < MAX_TOPICS ? [...t, id] : t));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!parsed.title) e.question = question.trim() ? "Add a question besides the #hashtags" : "Enter a poll question";
    const filled = options.map((o) => o.text.trim()).filter(Boolean);
    if (filled.length < options.length) e.options = "Fill in every answer option (or remove the empty ones)";
    else if (new Set(filled.map((t) => t.toLowerCase())).size !== filled.length) e.options = "Answer options must be different";
    if (!e.options && format === "image-per-option" && options.some((o) => !o.image && !o.imageUrl)) e.options = "Add an image for every option";
    if (format === "single-image" && !image && !imageUrl) e.image = "Add an image for this poll";
    if (!topics.length) e.topics = "Choose at least one topic";
    return e;
  };

  /** JSON body for the API; images are sent as compressed JPEG data URLs, like the app does. */
  const buildPayload = async (isDraft: boolean): Promise<ApiPollInput> => {
    const opts = options.filter(isFilled);
    const withImages = format === "image-per-option";
    return {
      title: parsed.title,
      image: format === "single-image" && image ? await imageToDataUrl(image) : null,
      // Updating a saved draft: drop its old poll image unless it is still a single-image poll that keeps it.
      ...(draftId ? { remove_image: !(format === "single-image" && (image || imageUrl)) } : {}),
      duration: DURATIONS[duration] ?? 0,
      allow_comment: allowComments,
      privacy: PRIVACY[visibility],
      is_anonymous: anonymous,
      is_draft: isDraft,
      options: await Promise.all(
        opts.map(async (o) => ({
          // An option that had an image but no longer should is re-created (a draft has no votes to keep).
          ...(o.id && (withImages || !o.imageUrl) ? { id: o.id } : {}),
          title: o.text.trim(),
          image: withImages && o.image ? await imageToDataUrl(o.image) : null,
        })),
      ),
      topics,
      tags: parsed.tags,
      tagged_people: people.map((u) => u.id),
    };
  };

  const send = async (isDraft: boolean) => {
    const body = await buildPayload(isDraft);
    return draftId ? updatePoll({ ...body, poll_id: draftId }).unwrap() : createPoll(body).unwrap();
  };

  const publish = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true'], [data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!requireAuth()) return;
    setSubmitting("publish");
    try {
      const poll = await send(false);
      router.push(`/poll/${poll.id}`);
    } catch (err) {
      setServerError(errorMessage(err as Parameters<typeof errorMessage>[0], published ? "Couldn't save your changes" : "Couldn't publish your poll"));
      setSubmitting(null);
    }
  };

  const saveDraft = async () => {
    setServerError(null);
    // A draft only needs a question; everything else can be finished later (in the app's Drafts too).
    if (!parsed.title) {
      setErrors({ question: "Enter a question to save a draft" });
      return;
    }
    setErrors({});
    if (!requireAuth()) return;
    setSubmitting("draft");
    try {
      const poll = await send(true);
      setDraftId(poll.id);
      // Take the saved option ids and images, so the next save updates them in place.
      setOptions((list) => {
        const saved: Option[] = poll.options.map((o) => ({ key: `o${++optionSeq}`, id: o.id, text: o.title, image: null, imageUrl: o.image }));
        const blank = list.filter((o) => !isFilled(o));
        return [...saved, ...blank].concat(Array.from({ length: Math.max(0, MIN_OPTIONS - saved.length - blank.length) }, newOption));
      });
      setImage(null);
      setImageUrl(poll.image);
      setDraftSaved(true);
    } catch (err) {
      setServerError(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't save the draft"));
    }
    setSubmitting(null);
  };

  return (
    <form onSubmit={publish} noValidate className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <div className="min-w-0 flex-1 space-y-4 xl:max-w-xl">
        <div className="flex items-center justify-between gap-3">
          <p className={`text-xs ${published ? "text-amber-700" : "text-gray-500"}`}>
            {published
              ? "Editing a published poll. Changing the question, image or options resets its votes and reactions."
              : draftId
                ? "Editing a draft. Publish it when it's ready."
                : "Create a new poll"}
          </p>
          <Link href="/create/drafts" className="shrink-0 text-xs font-medium text-indigo-600 hover:underline">
            Drafts{draftCount ? ` (${draftCount})` : ""}
          </Link>
        </div>
        <fieldset>
          <legend className="text-sm text-gray-800">Choose your poll format</legend>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
            {FORMATS.map((f) => (
              <CheckChoice key={f.id} name={`${uid}-format`} checked={format === f.id} onSelect={() => { touch(); setFormat(f.id); }}>
                <span className="text-xs font-medium">{f.label}</span>
              </CheckChoice>
            ))}
          </div>
        </fieldset>

        <Card title="Poll Details">
          <Field label="Poll Question" htmlFor={`${uid}-q`} error={errors.question}>
            <textarea
              id={`${uid}-q`}
              rows={3}
              maxLength={QUESTION_MAX}
              placeholder="What would you like to ask?"
              value={question}
              aria-invalid={!!errors.question}
              onChange={(e) => { touch(); setQuestion(e.target.value); }}
              className={`${fieldClass} resize-none`}
            />
          </Field>
          <div className="-mt-0.5 flex justify-between gap-3 text-[11px] text-gray-400">
            <span>Add #hashtags to help people find your poll.</span>
            <span>{question.length}/{QUESTION_MAX}</span>
          </div>

          {format === "single-image" && (
            <div className="mt-2" data-error={!!errors.image}>
              <p className="mb-1.5 text-sm font-medium text-gray-800">Poll Image</p>
              <ImagePicker file={image} src={imageUrl} onChange={(f) => { touch(); setImage(f); if (!f) setImageUrl(null); setErrors((x) => ({ ...x, image: undefined })); }} onError={(m) => setErrors((x) => ({ ...x, image: m }))} label="poll image" />
              {errors.image && <p className="mt-1 text-xs text-red-500">{errors.image}</p>}
            </div>
          )}

          <div className="mt-3" data-error={!!errors.options}>
            <p className="mb-1.5 text-sm font-medium text-gray-800">Answer Options</p>
            <ul className="space-y-2">
              {options.map((o, i) => (
                <li key={o.key} className="flex items-center gap-2">
                  {format === "image-per-option" && (
                    <ImagePicker compact file={o.image} src={o.imageUrl} onChange={(f) => updateOption(o.key, f ? { image: f } : { image: null, imageUrl: null })} onError={(m) => setErrors((x) => ({ ...x, options: m }))} label={`image for option ${i + 1}`} />
                  )}
                  <input
                    aria-label={`Option ${i + 1}`}
                    placeholder={`Option ${i + 1}`}
                    maxLength={80}
                    value={o.text}
                    onChange={(e) => updateOption(o.key, { text: e.target.value })}
                    className={fieldClass}
                  />
                  {options.length > MIN_OPTIONS && (
                    <button type="button" onClick={() => removeOption(o.key)} aria-label={`Remove option ${i + 1}`} className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-500">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {errors.options && <p className="mt-1 text-xs text-red-500">{errors.options}</p>}
            {options.length < MAX_OPTIONS && (
              <button type="button" onClick={addOption} className="mt-3 flex items-center gap-1.5 text-xs font-medium text-gray-700 hover:text-indigo-600">
                <span className="text-base leading-none">+</span> Add Option
              </button>
            )}
          </div>
        </Card>

        <div data-error={!!errors.topics}>
          <Card title="Choose Topic(s)" subtitle={`Add up to ${MAX_TOPICS} topics to help others find your poll. We'll show it to the people who'll enjoy it most!`}>
            {topicsLoading ? (
              <div className="flex flex-wrap gap-2" aria-label="Loading topics">
                {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="h-8 w-28 animate-pulse rounded-full bg-gray-100" />)}
              </div>
            ) : topicsError ? (
              <p className="text-xs text-red-600">
                Couldn&apos;t load topics.{" "}
                <button type="button" onClick={() => refetchTopics()} className="font-medium underline">Try again</button>
              </p>
            ) : (
            <div className="flex flex-wrap gap-2">
              {(topicList ?? []).map(({ id, title: name }) => {
                const selected = topics.includes(id);
                const disabled = !selected && topics.length >= MAX_TOPICS;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => toggleTopic(id)}
                    className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected ? "border-indigo-400 bg-indigo-100 text-indigo-900" : "border-transparent bg-blue-50 text-gray-800 enabled:hover:bg-blue-100"
                    }`}
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm shadow-sm">{topicEmoji(name)}</span>
                    {name}
                  </button>
                );
              })}
            </div>
            )}
            <p className={`mt-3 text-xs ${errors.topics ? "text-red-500" : "text-gray-500"}`}>{errors.topics ?? `${topics.length}/${MAX_TOPICS} selected`}</p>
          </Card>
        </div>

        <Card title="Who can see this poll?">
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="sr-only">Visibility</legend>
            {VISIBILITY.map((v) => (
              <CheckChoice key={v.id} name={`${uid}-vis`} checked={visibility === v.id} onSelect={() => { touch(); setVisibility(v.id); }}>
                {v.label}
              </CheckChoice>
            ))}
          </fieldset>
        </Card>

        <Card title="Poll Settings">
          <Field label="Duration" htmlFor={`${uid}-dur`}>
            <SelectInput id={`${uid}-dur`} options={DURATION_LABELS} value={duration} onChange={(e) => { touch(); setDuration(e.target.value || DURATION_LABELS[0]); }} />
          </Field>

          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex gap-2">
              <svg className="mt-0.5 h-4 w-4 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M5 21V4h11l-2 4 2 4H5" />
              </svg>
              <div>
                <p className="text-xs font-medium text-gray-800">Allow Comments</p>
                <p className="text-[11px] text-gray-500">Let people discuss this poll</p>
              </div>
            </div>
            <Toggle size="sm" checked={allowComments} onChange={(v) => { touch(); setAllowComments(v); }} label="Allow comments" />
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex gap-2">
              <svg className="mt-0.5 h-4 w-4 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0M3 3l18 18" />
              </svg>
              <div>
                <p className="text-xs font-medium text-gray-800">Post Anonymously</p>
                <p className="text-[11px] text-gray-500">Hide your name on this poll</p>
              </div>
            </div>
            <Toggle size="sm" checked={anonymous} onChange={(v) => { touch(); setAnonymous(v); }} label="Post anonymously" />
          </div>

          <TagPeople value={people} onChange={(v) => { touch(); setPeople(v); }} />
        </Card>
      </div>

      <aside className="w-full shrink-0 xl:sticky xl:top-22 xl:w-72">
        <section className="rounded-xl border border-gray-100 bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-900">Preview</h2>
          <div className="mt-3">
            <Preview question={parsed.title} tags={parsed.tags} options={options} format={format} image={image} savedImage={imageUrl} anonymous={anonymous} />
          </div>
          <div className="mt-4 rounded-lg bg-sky-50 p-3 text-[11px] leading-relaxed text-sky-700">
            <p className="font-semibold">Publishing Tips</p>
            <ul className="mt-1 list-inside list-disc">
              <li>Clear, concise questions get better engagement</li>
              <li>Provide balanced answer options</li>
              <li>Choose the right category for better reach</li>
              <li>Enable comments for deeper insights</li>
            </ul>
          </div>
        </section>
        <div className="mt-4 flex items-center gap-3">
          {!published && (
            <button type="button" onClick={saveDraft} disabled={!!submitting} className="rounded-md bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-100 disabled:opacity-60">
              {submitting === "draft" ? "Saving…" : "Save as Draft"}
            </button>
          )}
          <button type="submit" disabled={!!submitting} className="brand-gradient rounded-md px-3 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60">
            {submitting === "publish" ? (published ? "Saving…" : "Publishing…") : published ? "Save Changes" : "Publish Poll"}
          </button>
          {draftSaved && <span role="status" className="text-[11px] text-green-600">Draft saved</span>}
        </div>
        {serverError && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{serverError}</p>}
      </aside>
    </form>
  );
}
