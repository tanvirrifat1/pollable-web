// Shapes returned by the Django backend (inside ApiResponse `data`).

export type ApiUserInfo = {
  id: number | null; // null for anonymous polls
  username: string;
  name: string;
  is_premium: boolean;
  profile_image: string | null;
};

export type ApiPollOption = {
  id: number;
  title: string;
  image: string | null;
  vote_count: number;
  percentage: number;
};

export type ApiMyReaction = {
  is_reacted: boolean;
  is_bookmarked: boolean;
  is_voted: boolean;
  voted_option_id: number | false;
  voted_is_anonymous: boolean;
};

export type ApiPoll = {
  id: number;
  user: number;
  title: string;
  user_info: ApiUserInfo;
  image: string | null;
  image_full_url: string | null;
  duration: number | null;
  allow_comment: boolean;
  privacy: "everyone" | "only_following" | "link_only" | "only_me";
  end_date: string | null;
  is_anonymous: boolean;
  is_draft: boolean;
  created_at: string;
  options: ApiPollOption[];
  topics: { id: number; title: string; image: string }[];
  tags: { id: number; title: string }[];
  tagged_people: { id: number; user: number; user_username: string }[];
  vote_count: number;
  comment_count: number;
  react_count: number;
  bookmark_count: number;
  my_reaction: ApiMyReaction;
  poll_type: "text_only" | "single_image" | "multiple_images";
  is_my_poll: boolean;
  is_boosted: boolean;
};

export type ApiFeedPage = {
  polls: ApiPoll[];
  offset: number;
  limit: number;
  has_more: boolean;
};

export type ApiProfile = {
  id: number;
  username: string;
  name: string;
  phone: string;
  email: string | null;
  date_of_birth: string | null; // YYYY-MM-DD
  gender: string | null;
  ethnicity: string | null;
  image: string | null;
  full_image: string | null;
  biodata: string | null;
  is_private: boolean;
  is_premium: boolean;
  poll_count: number;
  follower_count: number;
  following_count: number;
};

export type ApiComment = {
  id: number;
  /** The comment this one replies to (a summary object), or null for a top-level comment. */
  parent: { id: number } | null;
  user: number;
  /** null when the comment was posted anonymously. */
  user_info: ApiUserInfo | null;
  content: string;
  is_anonymous: boolean;
  created_at: string;
};

/** A row in the signed-in user's followers / following lists. */
export type ApiConnection = {
  id: number;
  username: string;
  name: string;
  image: string | null;
  followed_at: string;
  follow_request_sent: boolean;
  /** Followers list: whether I follow them back. */
  is_following_back?: boolean;
  /** Following list: whether I (still) follow them. */
  is_followed_by_me?: boolean;
  is_premium: boolean;
};

export type ApiConnectionsPage = { users: ApiConnection[]; page: number; pages: number; total: number };

export type ApiSettings = { user: number; notification_on: boolean; theme: "light" | "dark" };

export type ApiBlockedUser = {
  id: number; // block id
  blocked_user: number;
  blocked_user_data: { id: number; username: string; name: string; image: string | null; full_image: string | null; is_premium: boolean };
  created_at: string;
};

export type ApiBlockedPage = { blocks: ApiBlockedUser[]; page: number; pages: number; total: number };

/** Admin-written legal page (content is HTML from the rich text editor). */
export type ApiLegalPage = { id: number; title: string; content: string; created_at: string; updated_at: string };

export type ApiPlan = {
  id: number;
  name: string;
  monthly_price: string | null; // decimal as string, e.g. "7.99"
  yearly_price: string | null;
  price: string | null; // legacy single price
  descriptions: { text: string }[];
};

export type ApiSubscription = {
  id: number;
  plan: ApiPlan | null;
  status: "free" | "premium" | "canceled" | string;
  price: string | null;
  duration_days: number | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  auto_renew: boolean;
  provider: "stripe" | "apple" | "google" | string;
  stripe_subscription_id: string | null;
};

export type ApiTopic = { id: number; title: string; image: string | null };

export type ApiUserSummary = { id: number; username: string; name: string; image: string | null; is_premium: boolean };

/** Body for POST /polls/ (create) and PUT /polls/ (update, with poll_id). Images are data URLs. */
export type ApiPollInput = {
  title: string;
  image: string | null;
  duration: number; // minutes, 0 = no end date
  allow_comment: boolean;
  privacy: ApiPoll["privacy"];
  is_anonymous: boolean;
  is_draft: boolean;
  /** `id` keeps an existing option (and its image) when updating. */
  options: { id?: number; title: string; image: string | null }[];
  topics: number[];
  tags: string[];
  tagged_people: number[];
  /** Update only: clears the poll's image when no new one is sent. */
  remove_image?: boolean;
};

export type ApiDemographicGroup = { label: string; count: number; percentage: number };

export type ApiDemographics = {
  id: number;
  total_votes: number;
  age: ApiDemographicGroup[];
  gender: ApiDemographicGroup[];
  ethnicity: ApiDemographicGroup[];
};

// ---------- Chats (ws/chats/, ws/chats/<room_uuid>/, ws/message-requests/) ----------

export type ApiChatUser = { id: number; username: string; name: string | null; image: string | null; full_image: string | null; is_premium: boolean };

export type ApiChatMember = { id: number; user: number; user_data: ApiChatUser; is_admin: boolean; is_active: boolean; joined_at: string; last_seen: string };

export type ApiChatMessage = {
  id: number;
  chat_room_uuid: string;
  sender: number;
  sender_info: ApiChatUser;
  message_type: "text" | "image";
  content: string | null;
  full_image: string | null;
  created_at: string;
  is_deleted: boolean;
  /** True when the user the message was serialized for has blocked the other person. */
  unblock_button?: boolean;
};

export type ApiChatRoom = {
  id: number;
  room_uuid: string;
  is_group: boolean;
  created_at: string;
  members: ApiChatMember[];
  last_message: ApiChatMessage | null;
  read_info: { unread_count: number; status: "read" | "unread" };
};

/** Per-member unread counts the chat sockets attach to message events. */
export type ApiReadCount = { total_messages: number; read_status: { user_id: number; username: string; unread_count: number }[] };

export type ApiMessageRequest = {
  id: number;
  sender: number;
  sender_data: ApiChatUser;
  receiver: number;
  chat_room_uuid: string | null;
  chat_room_id: number | null;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
};

/** GET /accounts/profile/?username= for someone else. Personal details (phone, email, birthday…) are not included. */
export type ApiPublicProfile = {
  id: number;
  username: string;
  name: string;
  image: string | null;
  full_image: string | null;
  biodata: string | null;
  is_private: boolean;
  is_premium: boolean;
  is_verified: boolean;
  poll_count: number;
  follower_count: number;
  following_count: number;
  is_me: boolean;
  is_following: boolean;
  follow_request_sent: boolean;
  is_followed_by_user: boolean;
  /** False for a private account you don't follow: polls and connections are hidden. */
  can_view_content: boolean;
};

// ---------- Notifications ----------

export type ApiNotificationUser = {
  id: number;
  username: string;
  name: string | null;
  full_image: string | null;
  is_premium: boolean;
  /** Whether I follow them / asked to (list responses only). */
  is_following?: boolean;
  follow_request_sent?: boolean;
};

export type ApiNotification = {
  id: number;
  notification_type: string; // follow, follow_request, poll_vote, poll_comment, poll_react, poll_report, mention, message_request, message_request_accepted, …
  title: string | null;
  /** Plain text, except follow_request where it's JSON with the sender and relationship id. */
  body: string | null;
  is_read: boolean;
  created_at: string;
  from_user: ApiNotificationUser | null;
  poll_info: { id: number; title: string; full_image: string | null } | null;
  activity_data: { type: string; content: string | null; chat_room: number | null } | null;
};

export type ApiNotificationPage = { items: ApiNotification[]; page: number; pages: number; total: number };

/** GET /social/activities/ — things I did (votes, comments, reactions, follows, tags…), newest first. */
export type ApiActivity = {
  id: number;
  type: "poll_vote" | "poll_comment" | "poll_react" | "poll_report" | "message_request" | "message" | "follow" | "mention";
  content: string;
  created_at: string;
  poll_info: { id: number; title: string; image: string | null } | null;
  receiver: number;
  receiver_data: { id: number; username: string; name: string | null; image: string | null } | null;
  chat_room: number | null;
};

export type ApiActivityPage = { items: ApiActivity[]; page: number; pages: number; total: number };

/** GET /polls/search/ — a page of matching polls (same shape as the feed) plus the topic filter, if any. */
export type ApiSearchPage = ApiFeedPage & { topic: { id: number; title: string } | null };
