import type { Interest, Location, Note, Place } from "../sdk.ts";
import type { AccountDTO, AccountMiniDTO, PublicAccount } from "./account.ts";
import type { BackgroundTextureSlug, Community, CommunityTheme, FontStyleSlug } from "./community.ts";
import type { CalendarEventTag } from "./event.ts";
import type { EventRegistrationAnswer } from "../api/secure/calendar.ts";

export interface CalendarEventRSVP {
    id: number;
    accountId: number;
    account: AccountDTO;
    createdAt: string;
    content: string;
    eventId: number;
    nostrId: string;
    pubkey: string;
    sig: string;
    tags: string;
    calendarEventId: number;
    status: string;
    // Answers to the event's registration questions, when the guest gave any.
    registrationAnswers?: { answers?: EventRegistrationAnswer[] } | null;
}

export interface CalendarEventAnnouncement {
    id: number;
    calendarEventId: number;
    noteId: number;
    note: Note;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    toDiscussion: boolean;
    toNostr: boolean;
    toEmail: boolean;
    toNotification: boolean;
    emailSubject?: string;
    // Who the announcement was emailed to: only sent to event admins, null for everyone else.
    emailRecipientIds: number[] | null;
}

export type AnnouncementDeliveryStatus =
    | "sent" // accepted by SendGrid, no delivery report yet
    | "deferred" // receiving server temporarily refusing it; SendGrid retries
    | "delivered" // accepted by the receiving server, or notification stored
    | "bounced" // receiving server rejected it
    | "dropped" // SendGrid did not send it (unsubscribed, earlier bounce, spam report…)
    | "failed" // sending to SendGrid failed
    | "skipped"; // nothing to send to (no email address)

// How an announcement reached a guest over one channel.
export interface AnnouncementChannelDelivery {
    status: AnnouncementDeliveryStatus;
    statusReason?: string;
    // Address the email went to.
    email?: string;
    // Missing for emails sent before delivery tracking.
    sentAt?: string;
    deliveredAt?: string;
    // Email only: first open (needs the guest's mail app to load images).
    openedAt?: string;
    // Notification only: read by the guest; missing if the guest deleted it.
    read?: boolean;
    // False for emails sent before delivery tracking: only "sent" is known.
    tracked: boolean;
}

// One guest an announcement was sent to (GET .../announcements/{id}/deliveries, event admins only).
export interface AnnouncementRecipient {
    account: PublicAccount;
    email?: AnnouncementChannelDelivery;
    notification?: AnnouncementChannelDelivery;
}

export interface CalendarEventNote {
    id: number;
    calendarEventId: number;
    noteId: number;
    note: Note;
    /** Whether the comment was published to Nostr (never for private events). */
    toNostr?: boolean;
}

/** One emoji's reactions on a note in an event's discussion (a "+" like counts as ❤️). */
export type EventDiscussionReaction = {
    emoji: string;
    /** Number of accounts that reacted with it */
    count: number;
    /** Whether the signed-in caller reacted with it */
    reactedByUser: boolean;
};

/** Reactions in an event's discussion by note ID, most used emoji first; notes without reactions are left out. */
export type EventDiscussionReactions = Record<number, EventDiscussionReaction[]>;

export type EventDiscussionReactionResponse = {
    noteId: number;
    /** The note's reactions after the change */
    reactions: EventDiscussionReaction[];
};

export type EventInterest = {
    id: number;
    name: string;
};

export type CalendarEventCohostRole = "admin" | "staff";

export type Cohost = {
    account: AccountDTO;
    accountId: number;

    calendarEventId: number;
    createdAt: string;
    id: number;
    invitationAcceptedAt: string | null;
    invitationDeclinedAt: string | null;
    role?: CalendarEventCohostRole;
    type?: CalendarEventCohostRole;
    updatedAt: string;
};
// A cohost as the public event (GET /events/{id}) shows it: the account is the public profile.
// The secure cohosts endpoint returns `Cohost`, with the full account.
export type PublicCohost = Omit<Cohost, "account"> & { account: PublicAccount };

export type CalendarEventSpeaker = {
    id: number;
    accountId: number;
    account: AccountDTO;
    calendarEventId: number;
    invitationReceivedAt?: string | null;
    invitationAcceptedAt?: string | null;
    invitationDeclinedAt?: string | null;
    notice: string | null;
    visible: boolean;
    rank: number;
    createdAt: string;
    updatedAt: string;
};

// A speaker as the public event (GET /events/{id}) shows it: the account is the public profile.
// The secure speakers endpoint returns `CalendarEventSpeaker`, with the full account.
export type PublicCalendarEventSpeaker = Omit<CalendarEventSpeaker, "account"> & { account: PublicAccount };

// Whom a guest follows when they register: nobody, the owner, or the owner plus admin cohosts and speakers.
export type CalendarEventAutoFollow = "none" | "owner" | "owner_cohosts_speakers";

export type CalendarEvent = {
    id: number;
    atag: string;
    placeId?: number;
    place: {
        id: number;
        name: string;
        osmRef: string;
    };
    interests: Interest[];
    accountId: number;
    account: PublicAccount;
    cohosts: Cohost[];
    isHidingAttendees?: boolean;
    /** The event's own page theme; unset means it inherits its community's theme. */
    themeId?: number;
    theme?: CommunityTheme;
    /** The event's own font style; unset means it inherits its community's style. */
    fontStyle?: FontStyleSlug;
    /** The event's own background texture; unset means it inherits its community's texture. */
    backgroundTexture?: BackgroundTextureSlug;
    announcements: CalendarEventAnnouncement[];
    content: string;
    createdAt: string;
    calendarEventRsvps?: CalendarEventRSVP[];
    dtag: string;
    end: string;
    endTzId?: string;
    eventId: number;
    geohash?: string;
    image: string;
    kind: number;
    knownAttendees?: PublicAccount[];
    sampleAttendees?: PublicAccount[];
    attendeeCount?: number;
    location?: string;
    /** Name of the venue (Google location, `googleId`) in event lists; absent when unknown or hidden. */
    venueName?: string;
    locationClarification?: string | null;
    nostrId: string;
    notes: CalendarEventNote[];
    pubkey: string;
    sig: string;
    isUnlisted?: boolean;
    start: string;
    startTzId?: string;
    summary: string;
    tags: string;
    title: string;
    venue?: Location;
    type: CalendarEventType;
    typeId?: number;
    url: string;
    website: string;
    googleId?: string;
    autoFollow: CalendarEventAutoFollow;
    isOrganizer: boolean;
    accountStripeConnectId?: number | null;
    contactEmail?: string;
    isOnline?: boolean;
    // Ticketing/RSVP handled on another website (`website`); RSVP confirmation emails are skipped.
    isExternallyManaged: boolean;
};

export type PlaceCalendarEvent = {
    id: number;
    createdAt: string;
    placeId: number;
    calendarEventId: number;
    calendarEvent: CalendarEvent;
};

export type CalendarEventType = {
    id: number;
    name: string;
    description: string;
};
export enum CalendarEventPeriod {
    Upcoming = "upcoming",
    Past = "past",
    /** Upcoming and past together, newest first (by end time). The api treats any other value this way. */
    All = "all",
}

/**
 * https://github.com/satlantis-dev/models/blob/main/calendar.go#L9
 */
export type Calendar = {
    id: number;
    name: string;
    description: string;
    slug: string;
    banner: string;
    account_id: number;
    account?: PublicAccount;
    eventTags: CalendarEventTag[];
    events: CalendarEvent[] | null;
    eventCount: number;
    upcomingEventCount?: number;
    isPublic: boolean;
    featured: boolean;
    place?: Place;
    placeId?: number;
    contributors?: AccountDTO[];
    numSubscriptions: number;
    createdAt: string;
    updatedAt: string;
    communityId?: number;
    community?: Community;
};

/**
 * The trimmed calendar shape the list endpoints return (discover, an account's calendars and
 * subscriptions). Single-calendar endpoints return `Calendar`.
 */
export type CalendarDTO = {
    id: number;
    account_id: number;
    /** The calendar owner. */
    owner?: AccountMiniDTO;
    name: string;
    description: string;
    slug: string;
    banner: string;
    createdAt: string;
    /** Absent from api builds older than the field. */
    updatedAt?: string;
    eventCount: number;
    upcomingEventCount?: number;
    eventTags?: CalendarEventTag[];
    numSubscriptions: number;
    placeId?: number;
    isPublic: boolean;
    featured: boolean;
    communityId?: number;
};

export interface CalendarEventSubmission {
    calendarId: number;
    event: CalendarEvent;
    submitter: AccountDTO;
}

export enum AccountCalendarRoleType {
    CalendarOwner = 1,
    CalendarContributor,
    CalendarViewer,
    CalendarInvited,
}

export type AccountCalendarRole = {
    accountId: number;
    account?: AccountDTO;
    calendarId: number;
    calendar?: Calendar;
    type: AccountCalendarRoleType;
    createdAt: string;
    updatedAt: string;
};
