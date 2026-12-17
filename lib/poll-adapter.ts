import type { ApiPoll, ApiUserInfo } from "@/lib/api/types";
import type { Poll, User, Visibility } from "@/lib/types";

const VISIBILITY: Record<ApiPoll["privacy"], Visibility> = {
  everyone: "everyone",
  only_following: "following",
  link_only: "link",
  only_me: "me",
};

/** Stable colour for users without a photo. */
export function hueFor(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 360;
}

export function toUser(info: ApiUserInfo): User {
  const anonymous = info.id === null;
  return {
    id: anonymous ? "anonymous" : String(info.id),
    name: info.name?.trim() || info.username,
    username: info.username,
    avatarHue: anonymous ? 220 : hueFor(info.username),
    avatarUrl: info.profile_image,
    anonymous,
  };
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "Just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: d > 300 ? "numeric" : undefined });
}

/** "3d" / "5h" until the end date, or null when there is none. Negative ms means it has ended. */
function remaining(endDate: string | null, now = Date.now()) {
  if (!endDate) return { label: undefined, ended: false };
  // The API sends a date ("2026-12-22"); treat it as the end of that day.
  const end = new Date(endDate.length <= 10 ? `${endDate}T23:59:59` : endDate).getTime();
  const ms = end - now;
  if (ms <= 0) return { label: undefined, ended: true };
  const h = Math.ceil(ms / 3_600_000);
  return { label: h >= 48 ? `${Math.round(h / 24)} days` : `${h}h`, ended: false };
}

/** Maps a backend poll to the shape the poll UI renders. */
export function toPoll(p: ApiPoll, opts: { pollOfTheDay?: boolean } = {}): Poll {
  const votedId = p.my_reaction.voted_option_id;
  const { label, ended } = remaining(p.end_date);
  const imageOptions = p.poll_type === "multiple_images";
  return {
    id: String(p.id),
    author: toUser(p.user_info),
    postedAgo: timeAgo(p.created_at),
    pollOfTheDay: opts.pollOfTheDay,
    question: p.title,
    kind: imageOptions ? "image" : "text",
    imageUrl: !imageOptions ? (p.image_full_url ?? p.image ?? undefined) : undefined,
    options: p.options.map((o) => ({ id: String(o.id), label: o.title, votes: o.vote_count, imageUrl: o.image ?? undefined, hue: hueFor(o.title) })),
    likes: p.react_count,
    comments: p.comment_count,
    topics: [...p.topics.map((t) => t.title), ...p.tags.map((t) => `#${t.title}`)],
    visibility: VISIBILITY[p.privacy] ?? "everyone",
    allowComments: p.allow_comment,
    duration: label,
    tags: p.tagged_people.map((t) => t.user_username),
    myVote: votedId ? String(votedId) : undefined,
    remote: { id: p.id, liked: p.my_reaction.is_reacted, saved: p.my_reaction.is_bookmarked, isMine: p.is_my_poll, ended },
  };
}

/** Option counts including my vote when it isn't in the server's numbers yet (an optimistic vote). */
export const pollTotals = (poll: Poll, votedFor: string | undefined) => {
  const options = poll.options.map((o) => ({ ...o, votes: o.votes + (votedFor === o.id && votedFor !== poll.myVote ? 1 : 0) }));
  return { options, total: options.reduce((s, o) => s + o.votes, 0) };
};
