"use client";

import { useMemo, useRef, useState, type FormEvent, type RefObject } from "react";
import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { hueFor, timeAgo, toUser } from "@/lib/poll-adapter";
import { errorMessage, useGetCommentsQuery, usePostCommentMutation } from "@/lib/store/api";
import { useSession } from "@/lib/store/session";

const MAX_LENGTH = 500;

/** A poll's comments, loaded and posted through the API (signed-in users only). */
export function CommentsSection({ pollId }: { pollId: number }) {
  const { ready, signedIn, me } = useSession();
  const { data: comments, isLoading, error } = useGetCommentsQuery(pollId, { skip: !signedIn });
  const [postComment, { isLoading: posting }] = usePostCommentMutation();
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: number; username: string } | null>(null);
  const [postError, setPostError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Newest top-level comments first, each followed by its replies (oldest first).
  const ordered = useMemo(() => {
    if (!comments) return [];
    const replies = new Map<number, typeof comments>();
    for (const c of comments) if (c.parent) replies.set(c.parent.id, [c, ...(replies.get(c.parent.id) ?? [])]);
    const top = comments.filter((c) => !c.parent || !comments.some((p) => p.id === c.parent!.id));
    return top.flatMap((c) => [c, ...(replies.get(c.id) ?? [])]);
  }, [comments]);

  if (!ready) return null;
  if (!signedIn)
    return (
      <section aria-label="Comments" className="mt-3 border-t border-gray-100 pt-3 text-center text-xs text-gray-500">
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">Sign in</Link> to read and write comments.
      </section>
    );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || posting) return;
    setPostError(null);
    // Only keep the reply link while the @mention is still in the text.
    const parentId = replyTo && content.startsWith(`@${replyTo.username}`) ? replyTo.id : undefined;
    try {
      await postComment({ pollId, content, parentId }).unwrap();
      setText("");
      setReplyTo(null);
    } catch (err) {
      setPostError(errorMessage(err as Parameters<typeof errorMessage>[0], "Couldn't post your comment"));
    }
  };

  const name = me ? me.name || me.username : "You";
  return (
    <section aria-label="Comments" className="mt-3 border-t border-gray-100 pt-3">
      <CommentForm
        inputRef={inputRef}
        avatar={<Avatar name={name} hue={me ? hueFor(me.username) : 220} src={me?.image} size="sm" />}
        text={text}
        setText={setText}
        onSubmit={submit}
        busy={posting}
      />
      {postError && <p role="alert" className="mt-1 pl-10 text-[11px] text-red-600">{postError}</p>}

      {isLoading ? (
        <p className="mt-3 text-center text-[11px] text-gray-400">Loading comments…</p>
      ) : error ? (
        <p className="mt-3 text-center text-[11px] text-red-600">{errorMessage(error, "Couldn't load comments")}</p>
      ) : !ordered.length ? (
        <p className="mt-3 text-center text-[11px] text-gray-400">No comments yet. Be the first!</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {ordered.map((c) => {
            const author = toUser(
              c.is_anonymous || !c.user_info ? { id: null, name: "Anonymous", username: "Anonymous", is_premium: false, profile_image: null } : c.user_info,
            );
            return (
              <CommentItem
                key={c.id}
                name={author.name}
                hue={author.avatarHue}
                avatarUrl={author.avatarUrl}
                text={c.content}
                time={timeAgo(c.created_at)}
                isReply={!!c.parent}
                onReply={
                  author.anonymous
                    ? undefined
                    : () => {
                        setReplyTo({ id: c.parent?.id ?? c.id, username: author.username });
                        setText((t) => (t.startsWith(`@${author.username} `) ? t : `@${author.username} ${t}`));
                        inputRef.current?.focus();
                      }
                }
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ---------- Shared pieces ----------

function CommentForm({
  inputRef,
  avatar,
  text,
  setText,
  onSubmit,
  busy = false,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  avatar: React.ReactNode;
  text: string;
  setText: (t: string) => void;
  onSubmit: (e: FormEvent) => void;
  busy?: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="flex items-start gap-2">
      {avatar}
      <div className="flex flex-1 items-end gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
        <textarea
          ref={inputRef}
          rows={1}
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Write a comment..."
          aria-label="Write a comment"
          className="max-h-32 flex-1 resize-none bg-transparent py-1 text-xs outline-none [field-sizing:content] placeholder:text-gray-400"
        />
        <button type="submit" disabled={!text.trim() || busy} className="brand-gradient shrink-0 rounded-md px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-40">
          {busy ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}

function CommentItem({
  name,
  hue,
  avatarUrl,
  text,
  time,
  isReply = false,
  like,
  onReply,
}: {
  name: string;
  hue: number;
  avatarUrl?: string | null;
  text: string;
  time: string;
  isReply?: boolean;
  like?: { liked: boolean; count: number; toggle: () => void };
  onReply?: () => void;
}) {
  return (
    <li className={`flex gap-2 ${isReply ? "pl-10" : ""}`}>
      <Avatar name={name} hue={hue} src={avatarUrl} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <p className="text-xs font-semibold text-gray-900">{name}</p>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-gray-700">{text}</p>
        </div>
        <div className="mt-1 flex gap-4 px-1 text-[11px] text-gray-500">
          <span>{time}</span>
          {like && (
            <button type="button" onClick={like.toggle} aria-pressed={like.liked} className={`font-medium ${like.liked ? "text-pink-600" : "hover:text-gray-800"}`}>
              Like{like.count > 0 && ` · ${like.count}`}
            </button>
          )}
          {onReply && (
            <button type="button" onClick={onReply} className="font-medium hover:text-gray-800">
              Reply
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
