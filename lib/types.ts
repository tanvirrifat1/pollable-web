// View models the UI renders; lib/poll-adapter.ts builds them from API responses.

export type User = {
  id: string;
  name: string;
  username: string;
  avatarHue: number;
  /** Profile photo from the API. */
  avatarUrl?: string | null;
  /** Poll posted anonymously: no profile to link to. */
  anonymous?: boolean;
};

export type Visibility = "everyone" | "following" | "link" | "me";

export type PollOption = { id: string; label: string; votes: number; hue?: number; imageUrl?: string };

export type Poll = {
  id: string;
  author: User;
  postedAgo: string;
  pollOfTheDay?: boolean;
  question: string;
  /** "image" = one picture per option; "text" = text options (optionally with one cover image). */
  kind: "image" | "text";
  coverHue?: number;
  imageUrl?: string;
  options: PollOption[];
  likes: number;
  comments: number;
  topics?: string[];
  visibility?: Visibility;
  allowComments?: boolean;
  duration?: string;
  tags?: string[];
  /** Option the current user had already voted for when the data was loaded. */
  myVote?: string;
  /** Set for polls that came from the backend; their state lives in the Redux API cache. */
  remote?: { id: number; liked: boolean; saved: boolean; isMine: boolean; ended: boolean };
};

export const formatVotes = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K votes` : `${n} vote${n === 1 ? "" : "s"}`);
