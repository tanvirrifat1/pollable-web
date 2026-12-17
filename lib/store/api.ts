import { createApi, fetchBaseQuery, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import type { SerializedError } from "@reduxjs/toolkit";
import { API_URL } from "@/lib/api/config";
import type { ApiActivity, ApiActivityPage, ApiPlan, ApiSubscription, ApiBlockedPage, ApiBlockedUser, ApiComment, ApiConnection, ApiLegalPage, ApiSettings, ApiConnectionsPage, ApiDemographics, ApiFeedPage, ApiPoll, ApiPollInput, ApiNotification, ApiNotificationPage, ApiSearchPage, ApiProfile, ApiPublicProfile, ApiTopic, ApiUserSummary } from "@/lib/api/types";

export const FEED_PAGE_SIZE = 10;

/** Every backend response is wrapped as `{ success, message, data }`. */
type Envelope<T> = { success?: boolean; message?: string; data: T };
const unwrap = <T,>(res: Envelope<T>) => res.data;

/** Minimal view of the store, so this file doesn't import store.ts (avoids a cycle). */
type WithAuth = { auth: { token: string | null } };

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as WithAuth).auth.token;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Poll", "Comments", "Me", "Feed", "Saved", "MyPolls", "Connections", "Settings", "Blocked", "Subscription", "Profile", "UserPolls", "Notifications", "NotificationCount", "Interests", "Drafts", "Activities"],
  endpoints: (build) => ({
    // ---------- Session ----------
    login: build.mutation<{ access: string; refresh: string }, { phone: string; password: string }>({
      query: (body) => ({ url: "/accounts/login/", method: "POST", body }),
      transformResponse: unwrap<{ access: string; refresh: string }>,
    }),
    /** Creates an unverified account and texts a 6-digit code to `phone` (E.164). */
    register: build.mutation<void, { username: string; name: string; phone: string; email: string; password: string }>({
      query: (body) => ({ url: "/accounts/register/", method: "POST", body }),
    }),
    /** Checks the signup code; on success the account is active and we get tokens. */
    verifyAccount: build.mutation<{ access: string; refresh: string }, { phone: string; otp: string }>({
      query: (body) => ({ url: "/accounts/otp-verify/", method: "POST", body: { action: "account_verify", ...body } }),
      transformResponse: unwrap<{ access: string; refresh: string }>,
    }),
    /** Forgot password, step 1: texts a reset code to the account's phone. */
    requestPasswordReset: build.mutation<void, string>({
      query: (phone) => ({ url: "/accounts/password/", method: "POST", body: { action: "reset_password_request", phone } }),
    }),
    /** Step 2: trades the texted code for a one-time reset secret. */
    verifyResetCode: build.mutation<string, { phone: string; otp: string }>({
      query: (body) => ({ url: "/accounts/otp-verify/", method: "POST", body: { action: "reset_request_activate", ...body } }),
      transformResponse: (res: Envelope<{ reset_secret: number | string }>) => String(res.data.reset_secret),
    }),
    /** Step 3: sets the new password with that secret. */
    resetPassword: build.mutation<void, { phone: string; reset_secret: string; new_password: string }>({
      query: (body) => ({ url: "/accounts/password/", method: "POST", body: { action: "reset_password", ...body } }),
    }),
    resendOtp: build.mutation<void, string>({
      query: (phone) => ({ url: "/accounts/otp-verify/", method: "POST", body: { action: "resend_otp", phone } }),
    }),
    getMe: build.query<ApiProfile, void>({
      query: () => "/accounts/profile/",
      transformResponse: unwrap<ApiProfile>,
      providesTags: ["Me"],
    }),
    /** Updates my profile. Multipart, so a new photo is sent as a file (field `image`). */
    updateProfile: build.mutation<ApiProfile, FormData>({
      query: (body) => ({ url: "/accounts/profile/", method: "PUT", body }),
      transformResponse: unwrap<ApiProfile>,
      // Reload the profile everywhere (top bar avatar, My Profile, composer).
      invalidatesTags: (_r, error) => (error ? [] : ["Me"]),
    }),

    // ---------- Settings ----------
    getSettings: build.query<ApiSettings, void>({
      query: () => "/accounts/settings/",
      transformResponse: unwrap<ApiSettings>,
      providesTags: ["Settings"],
    }),
    /** Private accounts approve followers; their polls and connections are hidden from others. */
    updatePrivacy: build.mutation<ApiProfile, boolean>({
      query: (isPrivate) => ({ url: "/accounts/profile/update-privacy/", method: "PUT", body: { private_mode: isPrivate ? "private" : "public" } }),
      transformResponse: unwrap<ApiProfile>,
      async onQueryStarted(isPrivate, { dispatch, queryFulfilled }) {
        const undo = dispatch(api.util.updateQueryData("getMe", undefined, (me) => {
          me.is_private = isPrivate;
        }));
        try {
          await queryFulfilled;
        } catch {
          undo.undo();
        }
      },
      invalidatesTags: (_r, error) => (error ? [] : ["Profile"]),
    }),
    updateSettings: build.mutation<ApiSettings, Partial<Pick<ApiSettings, "notification_on" | "theme">>>({
      query: (body) => ({ url: "/accounts/settings/", method: "PUT", body }),
      transformResponse: unwrap<ApiSettings>,
      async onQueryStarted(patch, { dispatch, queryFulfilled }) {
        const undo = dispatch(api.util.updateQueryData("getSettings", undefined, (s) => Object.assign(s, patch)));
        try {
          await queryFulfilled;
        } catch {
          undo.undo();
        }
      },
    }),
    changePassword: build.mutation<void, { old_password: string; new_password: string }>({
      query: (body) => ({ url: "/accounts/password/", method: "POST", body: { action: "change_password", ...body } }),
    }),
    /** Schedules the account for deletion (the API deactivates it right away). */
    deleteAccount: build.mutation<void, { password: string; reason: string }>({
      query: (body) => ({ url: "/accounts/profile/", method: "DELETE", body }),
    }),
    /** People I blocked (same list the app shows), 20 per page. */
    getBlockedUsers: build.infiniteQuery<ApiBlockedPage, void, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
      },
      query: ({ pageParam }) => `/chats/block/list/?page=${pageParam}&page_size=20`,
      transformResponse: (res: Envelope<{ blocks: ApiBlockedUser[]; pagination: { page: number; pages: number; total: number } }>) => ({
        blocks: res.data.blocks,
        ...res.data.pagination,
      }),
      providesTags: ["Blocked"],
    }),
    unblockUser: build.mutation<void, number>({
      query: (userId) => ({ url: `/chats/unblock/${userId}/`, method: "POST", body: {} }),
      invalidatesTags: (_r, error) => (error ? [] : ["Blocked"]),
    }),
    /** Privacy policy / terms; null when the admin hasn't published one yet (the API answers 404). */
    getLegalPage: build.query<ApiLegalPage | null, "privacy-policy" | "terms-conditions">({
      queryFn: async (page, _api, _extra, baseQuery) => {
        const res = await baseQuery(`/pages/${page}/`);
        if (res.error) return res.error.status === 404 ? { data: null } : { error: res.error };
        const data = (res.data as Envelope<ApiLegalPage | ApiLegalPage[]>).data;
        // Privacy policy comes back as a list; show the latest entry.
        const doc = Array.isArray(data) ? [...data].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] : data;
        return { data: doc ?? null };
      },
    }),

    // ---------- Subscription ----------
    getPlans: build.query<ApiPlan[], void>({
      query: () => "/billing/subscription/?action=plans",
      transformResponse: unwrap<ApiPlan[]>,
    }),
    /** My subscription row, or null when I never subscribed (the API answers 404). */
    getSubscription: build.query<ApiSubscription | null, void>({
      queryFn: async (_arg, _api, _extra, baseQuery) => {
        const res = await baseQuery("/billing/subscription/?action=current");
        if (res.error) return res.error.status === 404 ? { data: null } : { error: res.error };
        return { data: (res.data as Envelope<ApiSubscription>).data };
      },
      providesTags: ["Subscription"],
    }),
    /** Starts Stripe Checkout; returns the URL to send the browser to. */
    startCheckout: build.mutation<string, { planId: number; billing: "monthly" | "yearly" }>({
      query: ({ planId, billing }) => ({ url: "/billing/stripe/checkout/", method: "POST", body: { plan_id: planId, billing_type: billing, return_to: "web" } }),
      transformResponse: (res: Envelope<{ checkout_url: string }>) => res.data.checkout_url,
    }),
    /** After Stripe sends the user back: confirm the session and turn premium on. */
    confirmCheckout: build.mutation<{ status: string; is_premium: boolean; subscription: ApiSubscription | null }, string>({
      query: (sessionId) => ({ url: "/billing/stripe/confirm/", method: "POST", body: { session_id: sessionId } }),
      transformResponse: unwrap<{ status: string; is_premium: boolean; subscription: ApiSubscription | null }>,
      invalidatesTags: (_r, error) => (error ? [] : ["Me", "Subscription"]),
    }),
    /** cancel = stop renewing (premium stays until the period ends); resume = undo that. */
    manageSubscription: build.mutation<void, "cancel" | "resume">({
      query: (action) => ({ url: "/billing/subscription/", method: "POST", body: action === "cancel" ? { action, at_period_end: true } : { action } }),
      invalidatesTags: (_r, error) => (error ? [] : ["Me", "Subscription"]),
    }),

    // ---------- Messages (live data comes over the chat sockets; these are the actions) ----------
    /** Opens (or creates) the conversation with a user. For people you don't follow this also sends a message request. */
    startChat: build.mutation<{ chat_room_uuid: string; is_new_request: boolean }, number>({
      query: (receiver_id) => ({ url: "/chats/requests/", method: "POST", body: { receiver_id } }),
      transformResponse: unwrap,
    }),
    acceptMessageRequest: build.mutation<void, number>({
      query: (id) => ({ url: `/chats/requests/${id}/accept/`, method: "POST" }),
    }),
    /** Deletes the conversation for both people (also removes a pending request for it). */
    deleteChat: build.mutation<void, number>({
      query: (roomId) => ({ url: `/chats/${roomId}/delete/`, method: "DELETE" }),
    }),
    blockUser: build.mutation<void, number>({
      query: (userId) => ({ url: `/chats/block/${userId}/`, method: "POST" }),
      invalidatesTags: (_r, error) => (error ? [] : ["Blocked"]),
    }),

    // ---------- Feed ----------
    /** Home feed, loaded page by page (offset based). */
    getFeed: build.infiniteQuery<ApiFeedPage, void, number>({
      infiniteQueryOptions: {
        initialPageParam: 0,
        getNextPageParam: (lastPage, _all, lastPageParam) => (lastPage.has_more ? lastPageParam + FEED_PAGE_SIZE : undefined),
      },
      query: ({ pageParam }) => `/polls/feed/?limit=${FEED_PAGE_SIZE}&offset=${pageParam}`,
      transformResponse: unwrap<ApiFeedPage>,
      providesTags: (result) => [
        "Feed",
        ...(result ? result.pages.flatMap((p) => p.polls.map((poll) => ({ type: "Poll" as const, id: poll.id }))) : []),
      ],
    }),
    /** Polls matching text (title, options, topics) and/or a topic id; same visibility as the feed. */
    searchPolls: build.infiniteQuery<ApiSearchPage, { q: string; topic?: number }, number>({
      infiniteQueryOptions: {
        initialPageParam: 0,
        getNextPageParam: (lastPage, _all, lastPageParam) => (lastPage.has_more ? lastPageParam + FEED_PAGE_SIZE : undefined),
      },
      query: ({ queryArg: { q, topic }, pageParam }) =>
        `/polls/search/?q=${encodeURIComponent(q)}${topic ? `&topic=${topic}` : ""}&limit=${FEED_PAGE_SIZE}&offset=${pageParam}`,
      transformResponse: unwrap<ApiSearchPage>,
      providesTags: (result) => (result ? result.pages.flatMap((p) => p.polls.map((poll) => ({ type: "Poll" as const, id: poll.id }))) : []),
    }),
    /** People by name or username (signed in only); people who follow me come first. */
    searchPeople: build.query<{ users: ApiUserSummary[]; total: number }, { q: string; limit: number }>({
      query: ({ q, limit }) => `/accounts/users/?search=${encodeURIComponent(q)}&page=1&page_size=${limit}`,
      transformResponse: (res: Envelope<{ users: ApiUserSummary[]; pagination: { total_items: number } }>) => ({
        users: res.data.users,
        total: res.data.pagination.total_items,
      }),
    }),
    getTrending: build.query<ApiPoll[], void>({
      query: () => "/polls/trending/?hours=24&limit=5",
      transformResponse: (res: Envelope<{ polls: ApiPoll[] }>) => res.data.polls,
      providesTags: (result) => (result ?? []).map((p) => ({ type: "Poll" as const, id: p.id })),
    }),
    getPollOfTheDay: build.query<ApiPoll | null, void>({
      query: () => "/polls/poll-of-the-day/",
      transformResponse: (res: Envelope<{ poll: ApiPoll | null }>) => res.data.poll,
      providesTags: (result) => (result ? [{ type: "Poll" as const, id: result.id }] : []),
    }),
    /** Polls the user saved (bookmarked), newest save first. */
    getSavedPolls: build.query<ApiPoll[], void>({
      query: () => "/polls/?action=bookmark_polls",
      // The API returns them in the order they were saved (oldest first).
      transformResponse: (res: Envelope<ApiPoll[]>) => [...res.data].reverse(),
      providesTags: (result) => ["Saved", ...(result ?? []).map((p) => ({ type: "Poll" as const, id: p.id }))],
    }),
    // ---------- My profile ----------
    /** The signed-in user's published polls (plus polls they were tagged in and approved). */
    getMyPolls: build.query<ApiPoll[], void>({
      query: () => "/polls/?action=my_polls",
      transformResponse: unwrap<ApiPoll[]>,
      providesTags: (result) => ["MyPolls", ...(result ?? []).map((p) => ({ type: "Poll" as const, id: p.id }))],
    }),
    // ---------- Onboarding ----------
    /** Topic ids I picked as interests (they shape my feed). */
    getMyInterests: build.query<number[], void>({
      query: () => "/accounts/profile/interests/?action=my_interests",
      transformResponse: (res: Envelope<{ interests: { topic_id: number }[] }>) => res.data.interests.map((i) => i.topic_id),
      providesTags: ["Interests"],
    }),
    updateInterests: build.mutation<void, number[]>({
      query: (topics) => ({ url: "/accounts/profile/interests/", method: "PUT", body: { topics } }),
      invalidatesTags: (_r, error) => (error ? [] : ["Interests", "Feed"]),
    }),
    /** Onboarding answers as multipart: date_of_birth, gender, ethnicity, biodata, image (all optional). */
    completeOnboarding: build.mutation<void, FormData>({
      query: (body) => ({ url: "/accounts/onboard/", method: "POST", body }),
      invalidatesTags: (_r, error) => (error ? [] : ["Me"]),
    }),

    // ---------- Notifications ----------
    /** Newest first, 20 per page; `unread` limits it to unread ones. */
    getNotifications: build.infiniteQuery<ApiNotificationPage, { unread: boolean }, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
      },
      query: ({ queryArg, pageParam }) => `/social/notifications/?page=${pageParam}&page_size=20${queryArg.unread ? "&unread_only=true" : ""}`,
      transformResponse: (res: Envelope<{ notifications: ApiNotification[]; pagination: { page: number; pages: number; total: number } }>) => ({
        items: res.data.notifications,
        ...res.data.pagination,
      }),
      providesTags: ["Notifications"],
    }),
    getUnreadNotificationCount: build.query<number, void>({
      query: () => "/social/notifications/unread-count/",
      transformResponse: (res: Envelope<{ unread_count: number }>) => res.data.unread_count,
      providesTags: ["NotificationCount"],
    }),
    markNotificationRead: build.mutation<void, number>({
      query: (id) => ({ url: `/social/notifications/${id}/read/`, method: "POST", body: {} }),
      onQueryStarted: (id, ctx) => patchNotifications(ctx, (n) => (n.id === id ? (n.is_read = true) : undefined)),
      invalidatesTags: (_r, error) => (error ? ["Notifications"] : ["NotificationCount"]),
    }),
    markAllNotificationsRead: build.mutation<void, void>({
      query: () => ({ url: "/social/notifications/mark-all-read/", method: "POST", body: {} }),
      onQueryStarted: (_arg, ctx) => patchNotifications(ctx, (n) => void (n.is_read = true)),
      // Refetch so the "Unread" list empties out.
      invalidatesTags: ["Notifications", "NotificationCount"],
    }),
    deleteNotification: build.mutation<void, number>({
      query: (id) => ({ url: `/social/notifications/${id}/delete/`, method: "DELETE", responseHandler: "content-type" }),
      onQueryStarted: (id, ctx) => patchNotifications(ctx, undefined, (n) => n.id !== id),
      invalidatesTags: (_r, error) => (error ? ["Notifications"] : ["NotificationCount"]),
    }),
    /** Accepts a follow request from a follow_request notification. */
    acceptFollowRequest: build.mutation<void, number>({
      query: (relationshipId) => ({ url: `/social/follow-request-accept/${relationshipId}/`, method: "POST", body: {} }),
      invalidatesTags: (_r, error) => (error ? [] : ["Me", "Connections", "Profile"]),
    }),

    // ---------- My activity ----------
    getMyActivities: build.infiniteQuery<ApiActivityPage, void, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
      },
      query: ({ pageParam }) => `/social/activities/?page=${pageParam}&page_size=20`,
      transformResponse: (res: Envelope<{ activities: ApiActivity[]; pagination: { page: number; pages: number; total: number } }>) => ({
        items: res.data.activities,
        ...res.data.pagination,
      }),
      providesTags: ["Activities"],
    }),
    /** Hides an activity from my history (the backend keeps it, marked deleted). */
    deleteActivity: build.mutation<void, number>({
      query: (id) => ({ url: `/social/activities/${id}/delete/`, method: "DELETE", responseHandler: "content-type" }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const undo = dispatch(
          api.util.updateQueryData("getMyActivities", undefined, (draft) => {
            for (const page of draft.pages) page.items = page.items.filter((a) => a.id !== id);
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          undo.undo();
        }
      },
    }),

    // ---------- Other people's profiles ----------
    /** Someone's public profile by username; null when there's no such (active) user. */
    getUserProfile: build.query<ApiPublicProfile | null, string>({
      queryFn: async (username, _api, _extra, baseQuery) => {
        const res = await baseQuery(`/accounts/profile/?username=${encodeURIComponent(username)}`);
        if (res.error) return res.error.status === 404 ? { data: null } : { error: res.error };
        return { data: (res.data as Envelope<ApiPublicProfile>).data };
      },
      providesTags: (_r, _e, username) => [{ type: "Profile", id: username.toLowerCase() }],
    }),
    /** A user's polls I'm allowed to see (followers-only ones once I follow them), plus approved tags. */
    getUserPolls: build.query<ApiPoll[], number>({
      query: (userId) => `/polls/?action=user_polls&user_id=${userId}`,
      transformResponse: unwrap<ApiPoll[]>,
      providesTags: (result, _e, userId) => [{ type: "UserPolls", id: userId }, ...(result ?? []).map((p) => ({ type: "Poll" as const, id: p.id }))],
    }),
    /** Followers / following of me, or of `userId`, 20 per page. */
    getConnections: build.infiniteQuery<ApiConnectionsPage, { kind: "followers" | "following"; userId?: number }, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
      },
      query: ({ queryArg: { kind, userId }, pageParam }) => `/social/${kind}/?page=${pageParam}&page_size=20${userId ? `&user_id=${userId}` : ""}`,
      transformResponse: (
        res: Envelope<{ followers?: ApiConnection[]; following?: ApiConnection[]; pagination: { page: number; pages: number; total: number } }>,
      ) => ({ users: res.data.followers ?? res.data.following ?? [], ...res.data.pagination }),
      providesTags: ["Connections"],
    }),
    followUser: build.mutation<{ pending: boolean }, number>({
      query: (userId) => ({ url: `/social/follow/${userId}/`, method: "POST", body: {} }),
      // A private account turns the follow into a request.
      transformResponse: (res: Envelope<unknown>) => ({ pending: /request/i.test(res.message ?? "") }),
      // Profiles show follow state and counts; following can unlock followers-only polls.
      invalidatesTags: (_r, error) => (error ? [] : ["Connections", "Me", "Profile", "UserPolls"]),
    }),
    unfollowUser: build.mutation<void, number>({
      query: (userId) => ({ url: `/social/unfollow/${userId}/`, method: "POST", body: {} }),
      invalidatesTags: (_r, error) => (error ? [] : ["Connections", "Me", "Profile", "UserPolls"]),
    }),

    getPoll: build.query<ApiPoll, number>({
      query: (id) => `/polls/share/details/${id}/`,
      transformResponse: unwrap<ApiPoll>,
      providesTags: (_r, _e, id) => [{ type: "Poll", id }],
    }),

    // ---------- Poll actions (optimistic: the cached poll changes at once, undone on error) ----------
    vote: build.mutation<void, { pollId: number; optionId: number }>({
      query: ({ pollId, optionId }) => ({ url: `/polls/${pollId}/vote/`, method: "POST", body: { option_id: optionId } }),
      onQueryStarted: ({ pollId, optionId }, ctx) =>
        optimistic(ctx, pollId, (p) => {
          if (p.my_reaction.is_voted) return;
          const option = p.options.find((o) => o.id === optionId);
          if (!option) return;
          option.vote_count += 1;
          p.vote_count += 1;
          const total = p.options.reduce((s, o) => s + o.vote_count, 0);
          for (const o of p.options) o.percentage = total ? Math.round((o.vote_count / total) * 1000) / 10 : 0;
          p.my_reaction.is_voted = true;
          p.my_reaction.voted_option_id = optionId;
        }),
    }),
    toggleReact: build.mutation<void, number>({
      query: (pollId) => ({ url: `/polls/${pollId}/react/`, method: "POST", body: {} }),
      onQueryStarted: (pollId, ctx) =>
        optimistic(ctx, pollId, (p) => {
          p.react_count += p.my_reaction.is_reacted ? -1 : 1;
          p.my_reaction.is_reacted = !p.my_reaction.is_reacted;
        }),
    }),
    toggleBookmark: build.mutation<void, number>({
      query: (pollId) => ({ url: `/polls/${pollId}/bookmark/`, method: "POST", body: {} }),
      // Reload the Saved list so a newly saved poll appears there and an unsaved one leaves.
      invalidatesTags: (_r, error) => (error ? [] : ["Saved"]),
      onQueryStarted: (pollId, ctx) =>
        optimistic(ctx, pollId, (p) => {
          p.bookmark_count += p.my_reaction.is_bookmarked ? -1 : 1;
          p.my_reaction.is_bookmarked = !p.my_reaction.is_bookmarked;
        }),
    }),
    sharePoll: build.mutation<{ poll_id: number; shares: number }, number>({
      query: (pollId) => ({ url: `/polls/${pollId}/share/`, method: "POST", body: {} }),
      transformResponse: unwrap<{ poll_id: number; shares: number }>,
    }),
    reportPoll: build.mutation<void, { pollId: number; reason: string }>({
      query: ({ pollId, reason }) => ({ url: `/polls/${pollId}/report/`, method: "POST", body: { reason } }),
    }),
    deletePoll: build.mutation<void, number>({
      query: (pollId) => ({ url: "/polls/", method: "DELETE", body: { poll_id: pollId }, responseHandler: "content-type" }),
      invalidatesTags: (_r, error) => (error ? [] : ["Me", "Drafts"]), // poll count, drafts list
      async onQueryStarted(pollId, { dispatch, getState, queryFulfilled }) {
        await queryFulfilled;
        // Drop the poll from every cached list instead of refetching (the feed order is not stable).
        for (const { endpointName, originalArgs } of api.util.selectInvalidatedBy(getState() as never, [{ type: "Poll", id: pollId }])) {
          dispatch(api.util.updateQueryData(endpointName as never, originalArgs as never, ((draft: unknown) => removePoll(draft, pollId)) as never));
        }
      },
    }),

    // ---------- Create ----------
    getTopics: build.query<ApiTopic[], void>({
      query: () => "/polls/topics/",
      transformResponse: unwrap<ApiTopic[]>,
      keepUnusedDataFor: 3600,
    }),
    /** People search for tagging (same endpoint the app uses). */
    searchUsers: build.query<ApiUserSummary[], string>({
      query: (search) => `/accounts/users/?search=${encodeURIComponent(search)}&page=1&page_size=8`,
      transformResponse: (res: Envelope<{ users: ApiUserSummary[] }>) => res.data.users,
    }),
    /** Creates a poll, or a draft when `is_draft` is true. */
    createPoll: build.mutation<ApiPoll, ApiPollInput>({
      query: (body) => ({ url: "/polls/", method: "POST", body }),
      transformResponse: unwrap<ApiPoll>,
      // A published poll should show up in the feed and on my profile.
      invalidatesTags: (result) => (result ? (result.is_draft ? ["Drafts"] : ["Feed", "MyPolls", "Me"]) : []),
    }),
    /** Updates a poll (used to re-save or publish a draft created on this page). */
    updatePoll: build.mutation<ApiPoll, ApiPollInput & { poll_id: number }>({
      query: (body) => ({ url: "/polls/", method: "PUT", body }),
      transformResponse: unwrap<ApiPoll>,
      invalidatesTags: (result) => (result ? [{ type: "Poll", id: result.id }, "Drafts", ...(result.is_draft ? [] : (["Feed", "MyPolls", "Me"] as const))] : []),
    }),
    /** My unpublished drafts, newest first. */
    getMyDrafts: build.query<ApiPoll[], void>({
      query: () => "/polls/?action=my_polls&is_draft=true",
      transformResponse: unwrap<ApiPoll[]>,
      providesTags: ["Drafts"],
    }),
    /** Publishes a draft as it was saved. */
    publishDraft: build.mutation<ApiPoll, number>({
      query: (pollId) => ({ url: "/polls/", method: "PUT", body: { poll_id: pollId, is_draft: false } }),
      transformResponse: unwrap<ApiPoll>,
      invalidatesTags: (result) => (result ? ["Drafts", "Feed", "MyPolls", "Me"] : []),
    }),

    // ---------- Comments ----------
    getComments: build.query<ApiComment[], number>({
      query: (pollId) => `/polls/${pollId}/comment/`,
      // The API returns oldest first; show newest first.
      transformResponse: (res: Envelope<ApiComment[]>) => [...res.data].reverse(),
      providesTags: (_r, _e, pollId) => [{ type: "Comments", id: pollId }],
    }),
    postComment: build.mutation<ApiComment, { pollId: number; content: string; parentId?: number }>({
      query: ({ pollId, content, parentId }) => ({
        url: `/polls/${pollId}/comment/`,
        method: "POST",
        body: { content, ...(parentId ? { parent_comment_id: parentId } : {}) },
      }),
      transformResponse: unwrap<ApiComment>,
      async onQueryStarted({ pollId }, { dispatch, getState, queryFulfilled }) {
        const { data: comment } = await queryFulfilled;
        dispatch(api.util.updateQueryData("getComments", pollId, (list) => [comment, ...list]));
        patchPollEverywhere(dispatch, getState, pollId, (p) => {
          p.comment_count += 1;
        });
      },
    }),

    // ---------- Insights ----------
    getDemographics: build.query<ApiDemographics, number>({
      query: (pollId) => `/polls/${pollId}/demographics/`,
      transformResponse: unwrap<ApiDemographics>,
    }),
  }),
});

// ---------- Cache helpers ----------

type Dispatch = (action: unknown) => unknown;
type PatchHandle = { undo: () => void };

/** Applies `fn` to the poll wherever it is cached (feed pages, trending, poll of the day, detail). */
function patchPollEverywhere(dispatch: Dispatch, getState: () => unknown, pollId: number, fn: (p: ApiPoll) => void): PatchHandle[] {
  return api.util.selectInvalidatedBy(getState() as never, [{ type: "Poll", id: pollId }]).map(
    ({ endpointName, originalArgs }) =>
      dispatch(api.util.updateQueryData(endpointName as never, originalArgs as never, ((draft: unknown) => eachPoll(draft, pollId, fn)) as never)) as PatchHandle,
  );
}

async function optimistic(
  { dispatch, getState, queryFulfilled }: { dispatch: Dispatch; getState: () => unknown; queryFulfilled: Promise<unknown> },
  pollId: number,
  fn: (p: ApiPoll) => void,
) {
  const patches = patchPollEverywhere(dispatch, getState, pollId, fn);
  try {
    await queryFulfilled;
  } catch {
    patches.forEach((p) => p.undo());
  }
}

/**
 * Optimistically edits every cached notifications list (All and Unread): `fn` changes an
 * item, `keep` drops the ones it returns false for. Undone if the request fails.
 */
async function patchNotifications(
  { dispatch, getState, queryFulfilled }: { dispatch: Dispatch; getState: () => unknown; queryFulfilled: Promise<unknown> },
  fn?: (n: ApiNotification) => void,
  keep?: (n: ApiNotification) => boolean,
) {
  const patches = api.util.selectInvalidatedBy(getState() as never, ["Notifications"]).map(
    ({ endpointName, originalArgs }) =>
      dispatch(
        api.util.updateQueryData(endpointName as never, originalArgs as never, ((draft: { pages: ApiNotificationPage[] }) => {
          for (const page of draft.pages) {
            if (fn) page.items.forEach(fn);
            if (keep) page.items = page.items.filter(keep);
          }
        }) as never),
      ) as PatchHandle,
  );
  try {
    await queryFulfilled;
  } catch {
    patches.forEach((p) => p.undo());
  }
}

/** Calls `fn` for the poll with this id inside any cached shape we use. */
function eachPoll(draft: unknown, pollId: number, fn: (p: ApiPoll) => void) {
  if (!draft || typeof draft !== "object") return;
  if ("pages" in draft) {
    for (const page of (draft as { pages: ApiFeedPage[] }).pages) page.polls.filter((p) => p.id === pollId).forEach(fn);
  } else if (Array.isArray(draft)) {
    (draft as ApiPoll[]).filter((p) => p.id === pollId).forEach(fn);
  } else if ((draft as ApiPoll).id === pollId && "options" in draft) {
    fn(draft as ApiPoll);
  }
}

function removePoll(draft: unknown, pollId: number) {
  if (!draft || typeof draft !== "object") return draft;
  if ("pages" in draft) {
    for (const page of (draft as { pages: ApiFeedPage[] }).pages) page.polls = page.polls.filter((p) => p.id !== pollId);
    return draft;
  }
  if (Array.isArray(draft)) return (draft as ApiPoll[]).filter((p) => p.id !== pollId);
  if ((draft as ApiPoll).id === pollId) return null;
  return draft;
}

/** First field error from a DRF `errors` object, e.g. "title: This field is required." */
function firstDetail(details: unknown): string | null {
  if (!details || typeof details !== "object") return null;
  for (const [field, value] of Object.entries(details as Record<string, unknown>)) {
    const msg = Array.isArray(value) ? value[0] : value;
    if (typeof msg === "string") return field === "non_field_errors" ? msg : `${field} ${msg.replace(/^This field/, "")}`.trim();
  }
  return null;
}

/** Human-readable message from an RTK Query error (uses the backend's `message` when present). */
export function errorMessage(error: FetchBaseQueryError | SerializedError | undefined, fallback = "Something went wrong"): string {
  if (!error) return fallback;
  if ("status" in error) {
    if (error.status === "FETCH_ERROR") return "Can't reach the server. Check your connection.";
    const data = error.data as { message?: string; detail?: string; error?: { details?: unknown }; details?: unknown } | undefined;
    const details = firstDetail(data?.details ?? data?.error?.details);
    return [data?.message || data?.detail || fallback, details].filter(Boolean).join(": ");
  }
  return error.message || fallback;
}

/** DRF field errors as `{ field: "first message" }` (e.g. `{ username: "A user with that username already exists." }`). */
export function fieldErrors(error: unknown): Record<string, string> {
  const data = (error as { data?: { details?: unknown; error?: { details?: unknown } } } | undefined)?.data;
  const details = data?.details ?? data?.error?.details;
  if (!details || typeof details !== "object" || Array.isArray(details)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(details as Record<string, unknown>)) {
    const msg = Array.isArray(v) ? v[0] : v;
    if (typeof msg === "string") out[k] = msg;
  }
  return out;
}

export const {
  useLoginMutation,
  useRegisterMutation,
  useVerifyAccountMutation,
  useResendOtpMutation,
  useRequestPasswordResetMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
  useGetMeQuery,
  useStartChatMutation,
  useAcceptMessageRequestMutation,
  useDeleteChatMutation,
  useBlockUserMutation,
  useUpdateProfileMutation,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  useUpdatePrivacyMutation,
  useChangePasswordMutation,
  useDeleteAccountMutation,
  useGetBlockedUsersInfiniteQuery,
  useUnblockUserMutation,
  useGetLegalPageQuery,
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useStartCheckoutMutation,
  useConfirmCheckoutMutation,
  useManageSubscriptionMutation,
  useGetFeedInfiniteQuery,
  useGetTrendingQuery,
  useGetPollOfTheDayQuery,
  useGetPollQuery,
  useGetSavedPollsQuery,
  useGetMyPollsQuery,
  useGetConnectionsInfiniteQuery,
  useFollowUserMutation,
  useUnfollowUserMutation,
  useGetUserProfileQuery,
  useGetUserPollsQuery,
  useGetNotificationsInfiniteQuery,
  useSearchPollsInfiniteQuery,
  useGetMyInterestsQuery,
  useUpdateInterestsMutation,
  useCompleteOnboardingMutation,
  useSearchPeopleQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useAcceptFollowRequestMutation,
  useVoteMutation,
  useToggleReactMutation,
  useToggleBookmarkMutation,
  useSharePollMutation,
  useReportPollMutation,
  useDeletePollMutation,
  useGetCommentsQuery,
  usePostCommentMutation,
  useGetDemographicsQuery,
  useGetTopicsQuery,
  useSearchUsersQuery,
  useCreatePollMutation,
  useUpdatePollMutation,
  useGetMyDraftsQuery,
  useGetMyActivitiesInfiniteQuery,
  useDeleteActivityMutation,
  usePublishDraftMutation,
} = api;
