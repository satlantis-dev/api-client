import { type NostrEvent, NostrKind, prepareNostrEvent, type Tag } from "@blowater/nostr-sdk";
import type { func_GetJwt, func_GetNostrSigner } from "@satlantis/api-client";
import { OrderCurrency } from "../models/ticketing.ts";
import type { BackgroundTextureSlug, CommunityTheme, FontStyleSlug } from "../models/community.ts";
import type { AddonOrder } from "../models/product.ts";
import { copyURL, generateUUID, handleResponse } from "../helpers/_helper.ts";
import { safeFetch } from "../helpers/safe-fetch.ts";
import type { AccountDTO, PublicAccount, SearchAccountDTO } from "../models/account.ts";
import type {
    Calendar,
    CalendarEventAnnouncement,
    CalendarEventNote,
    CalendarEventRSVP,
    CalendarEventType,
    EventDiscussionReactions,
    PublicCalendarEventSpeaker,
    PublicCohost,
} from "../models/calendar.ts";
import type { AccountEventTicket, CalendarEventTag, EventUserTimeline } from "../models/event.ts";
import type { LocationDTO } from "../models/location.ts";
import type { BoundingBox, PlaceEvent } from "../models/place.ts";
import type { RefundOrderResponse } from "../models/order.ts";
import type {
    CalendarEventCoupon,
    CouponPreviewPayload,
    CouponPreviewResponse,
    CreateCouponPayload,
    GetEventCouponsResponse,
} from "../models/ticketing.ts";
import {
    type InvitationContact,
    type InvitationFailure,
    type IssuedTicket,
    MAX_INVITATION_CONTACTS,
} from "../models/invitation.ts";

// Re-exported so callers that already reach for these through the event
// invitation surface keep working; the definitions live in models/invitation.ts
// because the community endpoints share them.
export { type InvitationContact, type InvitationFailure, type IssuedTicket, MAX_INVITATION_CONTACTS };

export enum RsvpStatus {
    Accepted = "accepted",
    Waitlisted = "waitlisted",
    Tentative = "tentative",
    Declined = "declined",
    Rejected = "rejected",
    Requested = "requested",
    Invited = "invited",
}

export type RsvpStatusType = `${RsvpStatus}`;

export type EventUserRole = "admin" | "staff" | "attendee" | "none";

export interface EventUserPermissionResponse {
    role: EventUserRole;
}

export interface EventRsvpConfirmationMessage {
    title?: string;
    body?: string;
    links?: Record<string, string>;
}

export interface EventDetails {
    id: number;
    accountId: number;
    account: PublicAccount;
    announcements: CalendarEventAnnouncement[];
    atag: string;
    createdAt: string;
    calendarEventRsvps: CalendarEventRSVPExtended[];
    content: string;
    dtag: string;
    end: string;
    endTzId: string;
    eventId: number;
    event: PlaceEvent;
    geohash: string;
    image: string;
    calendarEventTags: CalendarEventTag[];
    location?: string;
    locationClarification?: string | null;
    kind: number;
    knownAttendees?: PublicAccount[];
    sampleAttendees?: PublicAccount[];
    attendeeCount?: number;
    // Externally managed events only: people with an RSVP that isn't invited, declined or rejected.
    interestedCount?: number;
    // Up to 6 of them, most followed first; absent when attendees are hidden.
    sampleInterested?: PublicAccount[];
    nostrId: string;
    notes: CalendarEventNote[];
    officialCalendar?: Calendar;
    officialCalendarId?: number;
    /** The event's own page theme; unset means it inherits its community's theme. */
    themeId?: number;
    theme?: CommunityTheme;
    /** The event's own font style; unset means it inherits its community's style. */
    fontStyle?: FontStyleSlug;
    /** The event's own background texture; unset means it inherits its community's texture. */
    backgroundTexture?: BackgroundTextureSlug;
    /** Heading of the speaker lineup on the event page; unset means "Speakers". */
    speakersTitle?: string;
    pubkey: string;
    sig: string;
    start: string;
    startTzId: string;
    summary: string;
    tags: string;
    title: string;
    typeId: number;
    type: CalendarEventType;
    url: string;
    website: string;
    // Ticketing/RSVP handled on another website (`website`); RSVP confirmation emails are skipped.
    isExternallyManaged: boolean;
    isSatlantisCreated: boolean;
    googleId: string;
    venueId: number | null;
    venue: LocationDTO;
    rsvpWaitlistedCount: number;
    rsvpWaitlistEnabledAt: string | null;
    rsvpAcceptedCount: number;
    rsvpGatedEnabledAt: string | null;
    featured: boolean;
    cohosts: PublicCohost[];
    speakers?: PublicCalendarEventSpeaker[] | null;
    ownershipChangedAt: string | null;
    rsvpLimit: number | null;
    place: EventDetailsPLace;
    country: {
        code: string;
        name: string;
    };

    registrationQuestions?: {
        questions: RegistrationQuestion[];
    };
    rsvpConfirmationMessage?: string | EventRsvpConfirmationMessage;

    userTicket?: UserTicketEventDetails;
    userTickets?: UserTicketEventDetails[];
    /**
     * The guest's newest still-resumable pending order, when there is one.
     * Authenticated callers only. Present for both rails, so a client that
     * only resumes on-chain orders must filter on `onchainExpiresAt`.
     */
    userOrder?: UserPendingOrderInfo;
    /**
     * The guest's paid ticket order on a gated or full event, taken without payment
     * (`deferPaymentUntilApproved`): `awaiting_approval` while the host reviews it or the
     * guest is waitlisted, then `pending` with `paymentDueAt` once they're in. Authenticated
     * callers only.
     */
    userApprovalOrder?: UserApprovalOrderInfo;
    isUnlisted: boolean;
    isHidingLocation?: boolean;
    /** Name of the venue (Google location, `googleId`) in event lists; absent when unknown or hidden. */
    venueName?: string;
    isHidingAttendees?: boolean;
    isOnline?: boolean;
    accountStripeConnectId?: number;
    contactEmail?: string;
    multipleTicketsPurchaseAllowedAt?: string | null;
    stripeStatus?: {
        isValid: boolean;
        reason?: string;
        /** Linked Stripe account (acct_xxx) and its status; set for event admins when an account is linked. */
        stripeAccountId?: string;
        status?: string;
    };
    guestListCounters?: {
        going: number;
        notGoing: number;
        pending: number;
        waitlisted: number;
    };
    // True when the event has an RSVP limit and every seat is taken. When the event
    // hides its attendees, it is the only capacity information non-staff get:
    // rsvpLimit is null and every rsvp*Count is 0.
    isFull?: boolean;
    // The organizer's plan allows embedding the ticket picker on another site
    // (/embed/events/{id}/tickets). Growth and Pro for now.
    ticketEmbedEnabled?: boolean;
    /** The organizer's plan also allows styling that embed: colors, corners, font (Pro). */
    ticketEmbedThemeEnabled?: boolean;
    /** The event's community owner's plan lets its events show the community's own top bar. */
    brandedShell?: boolean;
    // The caller has no ticket (accepted RSVP): calendarEventRsvps and knownAttendees
    // hold at most 6 attendees each; the counters are still complete.
    attendeesRestricted?: boolean;
    /** Unlisted, or members-only in any calendar: its announcements, comments and replies never go to Nostr. */
    isPrivate?: boolean;
    /** Card (fiat) orders can be paid at this event, through Stripe or PayWay; false = Bitcoin only. */
    acceptsCard?: boolean;
    userRsvp?: {
        id: number;
        accountId: number;
        status: string;
    };
}

export enum UserTicketStatus {
    TicketActive = "active",
    TicketUsed = "used",
    TicketRefunded = "refunded",
    TicketCanceled = "cancelled",
    TicketReissued = "reissued",
}

export interface UserTicketEventDetails {
    accountId: number;
    createdAt: Date;
    id: number;
    status: UserTicketStatus; // Default value is TicketActive
    code?: string;
    ticketTypeId: number;
    ticketTypeName: string;
}

/**
 * A pending Bitcoin order the guest can still pay, returned on event details
 * so the client can offer to resume it. `code` is the order code, which is
 * also the `paymentId` every payment endpoint resolves by — it feeds
 * `getEventTicketPaymentStatus` and `switchTicketPaymentMethod` unchanged.
 *
 * Both rails keep their own window and the backend resumes either, so the
 * rail is told apart by which expiry is set rather than by `paymentMethod`
 * alone. Dates are RFC3339 strings on the wire.
 */
export interface UserPendingOrderInfo {
    code: string;
    status: string;
    paymentMethod: TicketPaymentMethod;
    amountSats: number;
    /** Sats seen on the on-chain address. Overwritten per webhook, not summed. */
    receivedSats: number;
    remainingSats: number;
    currency: string;
    totalPrice: number;
    priceCurrency?: PriceCurrency;
    priceAmount?: number;
    /** On-chain address expiry. Absent on a Lightning-only order. */
    onchainExpiresAt?: string;
    /** Lightning invoice expiry (120 s). */
    lightningExpiresAt?: string;
    createdAt: string;
}

/**
 * A paid ticket order taken without payment until the guest is in: `awaiting_approval` while
 * the RSVP is requested or waitlisted, then `pending` once approved or moved up, to be paid
 * with `payApprovalOrder` before `paymentDueAt` or the seat goes to the next guest. Amounts
 * are minor units (cents) for fiat, sats for BTC; dates are RFC3339 strings.
 */
export interface UserApprovalOrderInfo {
    code: string;
    status: "awaiting_approval" | "pending";
    paymentDueAt?: string;
    totalPrice: number;
    currency: string;
    priceCurrency?: PriceCurrency;
    priceAmount?: number;
    orderItems?: EventTicketPurchaseResponse["orderItems"];
    cardMinimumTopUp?: number;
    createdAt: string;
    /**
     * The guest is approved (RSVP accepted) but no seat of their ticket type is free yet: the
     * order stays `awaiting_approval`, queued, and gets its `paymentDueAt` once a seat frees up.
     * Paying before then returns 409.
     */
    waitingForSeat?: boolean;
}

export interface PublicTicketDetails {
    id: number;
    code: string;
    status: UserTicketStatus;
    checkedInAt: string | null;
    createdAt?: string;
    purchasePrice?: number | null;
    purchaseCurrency?: OrderCurrency | null;
    ticketType: {
        name: string;
        description: string;
        priceCurrency: PriceCurrency | null;
        priceAmount: number | null;
        sellCurrencies?: SellCurrency[] | null;
        priceSats: number | null;
        priceFiat: number | null;
        fiatCurrency?: string;
        priceAmountForBTC?: number | null;
    };
    event: {
        id: number;
        title: string;
        description: string;
        startDate: string;
        endDate: string;
        location: string;
        image: string;
    };
    ticketHolder: {
        id: number;
        name: string;
        email: string;
        // The holder's RSVP status for the event, null without an RSVP.
        rsvpStatus?: string | null;
    };
    couponCode?: string;
    couponDiscountAmount?: number;
    couponDiscountPercent?: number;
    /** The host's post-registration message for this ticket, once the holder's RSVP is accepted. */
    confirmationMessage?: EventRsvpConfirmationMessage;
}

export interface EventDetailsPLace {
    banner: string;
    boundingBox: BoundingBox;
    id: number;
    name: string;
    level: string;
    osmRef: string;
}
// Event RSVP Interfaces
export interface EventRsvpItem {
    accountId: number;
    rsvpId: number;
    picture: string;
    displayName: string;
    username: string;
    followersCount: number;
    email?: string;
    npub: string;
    rsvpStatus: "accepted" | "tentative" | "declined" | "waitlisted" | "requested" | "rejected" | "invited";
    profileUrl: string;
    registrationTime: string;
    /** When the guest got their current status: first ticket bought or issued when Going with a ticket, else the status change. */
    statusUpdatedAt?: string;
    about: string;
    nip05: string;
    lightningAddress?: string;
    ticket: GetEventRsvpTicket;
    tickets?: GetEventRsvpTicket[];
    registrationAnswers: any;
    /** The guest's paid ticket order taken without payment until they're in (see `UserApprovalOrderInfo`). */
    approvalOrder?: UserApprovalOrderInfo;
}

export interface GetEventRsvpTicket {
    id: number;
    code: string;
    status: EventTicketStatus;
    orderId: number;
    orderItemId: number;
    ticketTypeId: number;
    ticketType: EventTicketType;
    purchasePrice: number;
    purchaseCurrency?: OrderCurrency;
    /** What was paid per ticket in the currency it was priced in (minor units); differs from purchasePrice when a fiat-priced ticket was paid in sats. */
    purchasePriceAmount?: number;
    purchasePriceCurrency?: OrderCurrency;
    createdAt: string;
    checkedInAt: null | Date;
}
export interface EventRsvpsResponse {
    items: EventRsvpItem[];
    total: number;
    rsvpDeclinedCount: number;
    rsvpAcceptedCount: number;
    rsvpWaitlistedCount: number;
    rsvpInvitedCount: number;
    rsvpTentativeCount: number;
    rsvpRequestedCount: number;
    rsvpRejectedCount: number;
    /** Tickets checked in (status "used"): the number of people who attended. Optional until the api serves it everywhere. */
    checkedInCount?: number;
    /** Guests (not tickets) with at least one ticket checked in: what `check_in: "checked_in"` returns. */
    checkedInGuestCount?: number;
    /** Guests with an active ticket and none checked in yet: what `check_in: "not_checked_in"` returns. */
    notCheckedInGuestCount?: number;
}

/** Guest-list check-in filter: guests with a ticket checked in, or holding a ticket and not checked in yet. */
export type GuestCheckInFilter = "checked_in" | "not_checked_in";

export interface GetEventRsvpsArgs {
    eventId?: string;
    /** Multiple values are serialized as CSV — the backend splits on comma. */
    status?: string | string[];
    page: number;
    limit: number;
    sort_by?: string;
    sort_order?: string;
    search?: string;
    /** Only the RSVP of this account (exact match). Use it to look up a known guest instead of `search`. */
    account_id?: number;
    /** Multiple values are serialized as CSV — the backend splits on comma. */
    ticket_type_id?: string | string[];
    /** Only guests who bought one of these add-ons. Multiple values are serialized as CSV. */
    addon_id?: string | string[];
    /** checked_in: guests with at least one ticket checked in; not_checked_in: guests with an active ticket and none checked in yet. */
    check_in?: GuestCheckInFilter;
    options?: {
        signal: AbortSignal;
    };
}

export interface GetEventCalendarsArgs {
    eventId?: string | number;
}

/**
 * Extended RSVP with notification tracking and Satlantis flags
 */
export interface CalendarEventRSVPExtended extends CalendarEventRSVP {
    kind: number;
    NotificationWeekSent: boolean;
    NotificationDaySent: boolean;
    NotificationHourSent: boolean;
    IsSatlantisCreated: boolean;
}

/**
 * `markdown: true` returns the description as Markdown in `content`, which is how it is stored
 * and what the web-app renders and edits. Without it the api returns the same description as
 * plain text, for clients that do not render Markdown.
 */
export const getEventDetails = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: { eventId: string; markdown?: boolean },
): Promise<EventDetails | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/events/${args.eventId}`;
    if (args.markdown) {
        url.searchParams.set("markdown", "true");
    }

    const jwtToken = getJwt();

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventDetails>(response);
};

/** Emoji reactions on the comments, announcements and replies in an event's discussion. */
export const getEventDiscussionReactions = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: { eventId: number },
): Promise<EventDiscussionReactions | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/events/${args.eventId}/discussion/reactions`;

    const headers = new Headers();
    const jwtToken = getJwt();
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventDiscussionReactions>(response);
};

/**
 * GET /tickets/public/{code}. Without a JWT it returns only the ticket the code names (or the
 * order's tickets for an order code), with no holder emails; the buyer and the event's staff get
 * every paid ticket the buyer has for the event, emails included.
 */
export const getPublicTicketDetails = (urlArg: URL, getJwt: () => string) =>
async (
    args: { code: string },
): Promise<PublicTicketDetails[] | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/tickets/public/${args.code}`;

    const headers = new Headers();
    const jwtToken = getJwt();
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }
    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<PublicTicketDetails[]>(response);
};

export interface GetEventsArgs {
    destination?: string;
    /** Filter by destination (place) id. Sent as `?placeId=`, which the backend reads. */
    placeId?: number;
    /**
     * @deprecated The backend reads `placeId`, so `?place_id=` is silently ignored. Use `placeId`.
     * Kept only so existing callers keep compiling.
     */
    place_id?: number;
    type?: string;
    period?: string;
    search?: string;
    start_date?: string;
    end_date?: string;
    my_events?: string;
    page: number;
    limit: number;
}

export const getEvents = (urlArg: URL, getJwt?: () => string) =>
async (args: GetEventsArgs, options?: {
    signal: AbortSignal;
}): Promise<EventDetails[] | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/events`;
    Object.keys(args).forEach((key) => {
        url.searchParams.set(key, (args as any)[key]);
    });

    const headers = new Headers();
    if (getJwt) {
        const jwtToken = getJwt();
        if (jwtToken !== "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
        signal: options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventDetails[]>(response);
};

export const getEventCalendars = (urlArg: URL) =>
async (
    args: GetEventCalendarsArgs,
): Promise<Calendar[] | Error> => {
    const url = copyURL(urlArg);

    url.pathname = `/events/${args.eventId}/calendars`;

    const queryParams = { ...args };
    delete queryParams.eventId;

    Object.keys(queryParams).forEach((key) => {
        if (!!(queryParams as any)[key]) {
            url.searchParams.set(key, (queryParams as any)[key]);
        }
    });

    const response = await safeFetch(url, {
        method: "GET",
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<Calendar[]>(response);
};

export interface GetLinkableCalendarsForEventArgs {
    eventId: string | number;
}

/** Calendars the user can set as this event's official calendar: their own
 *  calendars (including community-linked ones) merged with calendars already
 *  linked to the event, deduped and sorted server-side. */
export const getLinkableCalendarsForEvent = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: GetLinkableCalendarsForEventArgs,
): Promise<Calendar[] | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/linkable-calendars`;

    const jwtToken = getJwt();
    const headers = new Headers();
    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<Calendar[]>(response);
};

export const getEventRsvps = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: GetEventRsvpsArgs,
): Promise<EventRsvpsResponse | Error> => {
    const url = copyURL(urlArg);
    const jwtToken = getJwt();
    let headers;
    if (jwtToken !== "") {
        headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    url.pathname = `/secure/events/${args.eventId}/rsvps`;

    const { eventId: _eventId, options: _options, ...queryParams } = args;
    for (const [key, value] of Object.entries(queryParams)) {
        if (value === undefined || value === null || value === "") continue;
        if (Array.isArray(value) && value.length === 0) continue;
        url.searchParams.set(key, String(value));
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
        signal: args.options?.signal,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<EventRsvpsResponse>(response);
};

export const getEventUserPermission = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: { eventId: number },
): Promise<EventUserPermissionResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/permissions/events/${args.eventId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<EventUserPermissionResponse>(response);
};

export interface PublicEventRsvpItem {
    id: number;
    accountId: number;
    account: AccountDTO;
    calendarEventId: number;
    status: "accepted" | "tentative" | "declined" | "waitlisted" | "requested" | "rejected" | "invited";
    createdAt: string;
    acceptedAt?: string;
    rejectedAt?: string;
    invitationMessage?: string;
    registrationAnswers: any;
}

export interface PublicEventRsvpsResponse {
    items: PublicEventRsvpItem[];
    total: number;
    page: number;
    limit: number;
    // The caller has no ticket (accepted RSVP): items is only a preview of the first
    // 6 RSVPs (none after page 1), total still counts them all.
    restricted?: boolean;
}

export interface GetPublicEventRsvpsArgs {
    eventId: string | number;
    page: number;
    limit: number;
    sort_by?: "followers_count" | "rsvp_date" | "name" | "status";
    sort_order?: "asc" | "desc";
    status?: string;
}

// Signed-in callers send their token: only guests with a ticket and event staff
// get the full list, everyone else a preview (see PublicEventRsvpsResponse.restricted).
export const getPublicEventRsvps = (urlArg: URL, getJwt?: func_GetJwt) =>
async (
    args: GetPublicEventRsvpsArgs,
): Promise<PublicEventRsvpsResponse | Error> => {
    const url = copyURL(urlArg);

    url.pathname = `/events/${args.eventId}/rsvps`;

    const { eventId: _eventId, ...queryParams } = args;
    for (const [key, value] of Object.entries(queryParams)) {
        if (value === undefined || value === null || value === "") continue;
        url.searchParams.set(key, String(value));
    }

    const headers = new Headers();
    const jwtToken = getJwt?.();
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<PublicEventRsvpsResponse>(response);
};

export interface GetEventAttendeesArgs {
    eventId: string | number;
    status?: RsvpStatus.Accepted | RsvpStatus.Waitlisted | RsvpStatus.Tentative | RsvpStatus.Requested;
}

export const getEventAttendees = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: GetEventAttendeesArgs,
): Promise<AccountDTO[] | Error> => {
    const url = copyURL(urlArg);
    const jwtToken = getJwt();
    let headers;
    if (jwtToken !== "") {
        headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    url.pathname = `/secure/events/${args.eventId}/attendees`;

    if (args.status) {
        url.searchParams.set("status", args.status);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<AccountDTO[]>(response);
};

export interface UpdateRsvpStatusItem {
    id: number;
    status: "accepted" | "tentative" | "declined" | "waitlisted" | "requested" | "rejected" | "invited";
}

export interface UpdateRsvpStatusRequest {
    items: UpdateRsvpStatusItem[];
}

export interface UpdateRsvpStatusResultItem {
    id: number;
    /**
     * The RSVP's status after processing, which can differ from the requested
     * one - `acceptRsvp` on a full event resolves to `waitlisted`/`rejected`.
     * Only set on success.
     */
    status?: RsvpStatusType;
    success: boolean;
    error?: string;
}

export interface UpdateRsvpStatusResponse {
    results: UpdateRsvpStatusResultItem[];
}

export const updateRsvpStatus = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    items: UpdateRsvpStatusItem[],
): Promise<UpdateRsvpStatusResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/rsvps`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload: UpdateRsvpStatusRequest = { items };

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<UpdateRsvpStatusResponse>(response);
};

/**
 * Reviews a single gated RSVP request.
 *
 * Distinct from `updateRsvpStatus`, which force-writes statuses and bypasses
 * the event's capacity checks. These endpoints keep gating/waitlisting logic
 * intact, so an `accept` on a full event resolves to `waitlisted` (or
 * `rejected`) - read `results[0].status` for what actually happened.
 */
type RsvpReviewAction = "accept" | "reject" | "decline";

const reviewRsvpRequest = (urlArg: URL, getJwt: func_GetJwt, action: RsvpReviewAction) =>
async (
    rsvpId: number,
): Promise<UpdateRsvpStatusResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/rsvps/${rsvpId}/${action}`;

    const jwtToken = getJwt();
    const headers = new Headers();

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<UpdateRsvpStatusResponse>(response);
};

export const acceptRsvp = (urlArg: URL, getJwt: func_GetJwt) => reviewRsvpRequest(urlArg, getJwt, "accept");

export const rejectRsvp = (urlArg: URL, getJwt: func_GetJwt) => reviewRsvpRequest(urlArg, getJwt, "reject");

/**
 * Declines an RSVP: a guest turning down their invitation or saying they're no
 * longer going. Unlike `rejectRsvp` (the host turning a guest away), the guest
 * can RSVP again later. Cancels the RSVP's tickets.
 */
export const declineRsvp = (urlArg: URL, getJwt: func_GetJwt) => reviewRsvpRequest(urlArg, getJwt, "decline");

export interface GetRandomizedEventsArgs {
    placeId?: number;
    type?: number;
    interests?: string;
    search?: string;
}

export const getRandomizedEvents =
    (urlArg: URL, getJwt?: () => string) =>
    async (args: GetRandomizedEventsArgs): Promise<EventDetails[] | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/events/randomized`;
        Object.keys(args).forEach((key) => {
            if (!!(args as any)[key]) {
                url.searchParams.set(key, (args as any)[key]);
            }
        });

        const headers = new Headers();

        if (getJwt) {
            const jwtToken = getJwt();
            if (jwtToken !== "") {
                headers.set("Authorization", `Bearer ${jwtToken}`);
                headers.set("Content-Type", "application/json");
            }
        }
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDetails[]>(response);
    };

export interface GetPopularEventsArgs {
    placeId?: number;
}

export const getPopularEvents =
    (urlArg: URL, getJwt?: () => string) =>
    async (args: GetPopularEventsArgs): Promise<EventDetails[] | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/events/popular`;
        Object.keys(args).forEach((key) => {
            if (!!(args as any)[key]) {
                url.searchParams.set(key, (args as any)[key]);
            }
        });

        const headers = new Headers();
        if (getJwt) {
            const jwtToken = getJwt();
            if (jwtToken !== "") {
                headers.set("Authorization", `Bearer ${jwtToken}`);
                headers.set("Content-Type", "application/json");
            }
        }

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDetails[]>(response);
    };

export interface GetNewestEventsArgs {
    placeId?: number;
}

export const getNewestEvents =
    (urlArg: URL, getJwt?: func_GetJwt) =>
    async (args: GetNewestEventsArgs): Promise<EventDetails[] | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/events/newest`;
        Object.keys(args).forEach((key) => {
            if (!!(args as any)[key]) {
                url.searchParams.set(key, (args as any)[key]);
            }
        });

        const headers = new Headers();

        if (getJwt) {
            const jwtToken = getJwt();
            if (jwtToken !== "") {
                headers.set("Authorization", `Bearer ${jwtToken}`);
                headers.set("Content-Type", "application/json");
            }
        }
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDetails[]>(response);
    };

export interface GetFeaturedEventsArgs {
    placeId?: number;
}

export const getFeaturedEvents =
    (urlArg: URL, getJwt?: func_GetJwt) =>
    async (args: GetFeaturedEventsArgs): Promise<EventDetails[] | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/events/featured`;
        Object.keys(args).forEach((key) => {
            if (!!(args as any)[key]) {
                url.searchParams.set(key, (args as any)[key]);
            }
        });

        const headers = new Headers();
        if (getJwt) {
            const jwtToken = getJwt();
            if (jwtToken !== "") {
                headers.set("Authorization", `Bearer ${jwtToken}`);
                headers.set("Content-Type", "application/json");
            }
        }

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDetails[]>(response);
    };

/** A position to look around, e.g. from the browser's geolocation. */
export interface NearbyArgs {
    lat: number;
    lng: number;
}

/**
 * Upcoming, listed, in-person events within about 150 km of `lat`/`lng`, soonest
 * first, capped at 20 server-side. Empty when nothing is near.
 */
export const getNearbyEvents =
    (urlArg: URL, getJwt?: func_GetJwt) => async (args: NearbyArgs): Promise<EventDetails[] | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/events/nearby`;
        url.searchParams.set("lat", String(args.lat));
        url.searchParams.set("lng", String(args.lng));

        const headers = new Headers();
        const jwtToken = getJwt?.() ?? "";
        if (jwtToken !== "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        const response = await safeFetch(url, { method: "GET", headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDetails[]>(response);
    };

export interface GetRecommendedEventsArgs {
    placeId?: number;
}

export const getRecommendedEvents =
    (urlArg: URL, getJwt: func_GetJwt) =>
    async (args: GetRecommendedEventsArgs): Promise<EventDetails[] | Error> => {
        const url = copyURL(urlArg);
        const jwtToken = getJwt();
        let headers;
        if (jwtToken !== "") {
            headers = new Headers();
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }
        url.pathname = `/secure/events/recommended`;
        Object.keys(args).forEach((key) => {
            if (!!(args as any)[key]) {
                url.searchParams.set(key, (args as any)[key]);
            }
        });

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDetails[]>(response);
    };

export const saveRegistrationQuestions = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    questions: RegistrationQuestion[],
    options?: {
        signal: AbortSignal;
    },
): Promise<{ success: boolean; message: string } | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/questions`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload = { questions };

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        success: boolean;
        message: string;
    }>(response);
};

export const saveRsvpConfirmationMessage = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    payload: EventRsvpConfirmationMessage,
    options?: {
        signal: AbortSignal;
    },
): Promise<{ success: boolean; message: string } | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/confirmation-message`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload || {}),
        signal: options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        success: boolean;
        message: string;
    }>(response);
};

/**
 * Sends an event admin a preview of the email guests get once registered (RSVP accepted),
 * with the registration confirmation message they would see: a ticket type's own message,
 * else the event's. Nothing is stored.
 */
export const sendRsvpConfirmationPreview = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    eventId: number;
    email: string;
    /** Preview as a guest with a ticket of this ticket type: its name and its own message. */
    ticketTypeId?: number;
    /** Ticket type name to show instead of ticketTypeId's, e.g. for one not saved yet. */
    ticketTypeName?: string;
    /**
     * Unsaved message to preview: the ticket type's when ticketTypeId or ticketTypeName is
     * set, else the event's. One without a title means none. Omit it for the saved messages.
     */
    confirmationMessage?: EventRsvpConfirmationMessage;
}): Promise<{} | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/confirmation-message/preview`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload = {
        email: args.email,
        ticketTypeId: args.ticketTypeId,
        ticketTypeName: args.ticketTypeName,
        confirmationMessage: args.confirmationMessage,
    };
    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{}>(response);
};

export const markCalendarEventAsFeatured = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<{ success: boolean; message: string } | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/featured`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        success: boolean;
        message: string;
    }>(response);
};

export const unmarkCalendarEventAsFeatured = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<{ success: boolean; message: string } | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/unfeatured`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload = { eventId };

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        success: boolean;
        message: string;
    }>(response);
};

/** @deprecated Superseded by {@link EventInvitationResult}. */
export interface InviteAttendeesResponse {
    emails?: Record<string, string | true>;
    npubs?: Record<string, string | true>;
}

/**
 * @deprecated `POST /secure/events/{id}/invite` is superseded by
 * {@link inviteEventGuests} and {@link inviteEventGuestsCSV} (SAT-5601), which
 * accept a per-contact name and return a richer result. Kept while the old
 * route is still served.
 */
export const inviteAttendees = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    eventId: number;
    emails?: string[];
    npubs?: string[];
    emailSubject?: string;
    invitationMessage?: string;
    ticketTypeId?: number;
    /**
     * Issue a complimentary ticket of `ticketTypeId` instead of only inviting to
     * it (SAT-5768). Omitted, the backend defaults it to `true` whenever
     * `ticketTypeId` is present; pass `false` to invite without issuing. `true`
     * without a `ticketTypeId` is rejected with a 400.
     */
    issueTickets?: boolean;
    /**
     * Groups the requests of one send (SAT-6231): requests with the same key
     * for the event are recorded as one sent invitation. At most 64 characters.
     */
    sendKey?: string;
    options?: {
        signal: AbortSignal;
    };
}): Promise<InviteAttendeesResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/invite`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload = {
        emails: args.emails,
        npubs: args.npubs,
        emailSubject: args.emailSubject,
        invitationMessage: args.invitationMessage,
        ticketTypeId: args.ticketTypeId,
        issueTickets: args.issueTickets,
        sendKey: args.sendKey,
    };
    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: args.options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<InviteAttendeesResponse>(response);
};

export const sendInviteAttendeesPreview = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    eventId: number;
    email: string;
    emailSubject?: string;
    invitationMessage?: string;
    /** Tickets the real invitation issues to each guest; shown in the preview, never minted. */
    tickets?: { ticketTypeId: number; quantity: number }[];
}): Promise<{} | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/invite/preview`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload = {
        email: args.email,
        emailSubject: args.emailSubject,
        invitationMessage: args.invitationMessage,
        tickets: args.tickets,
    };
    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{}>(response);
};

/** Shared result shape of both guest invitation endpoints. */
export interface EventInvitationResult {
    invited: SearchAccountDTO[];
    alreadyInvited: SearchAccountDTO[];
    failed: InvitationFailure[];
}

export type InviteEventGuestsArgs = {
    eventId: number;
    contacts: InvitationContact[];
    emailSubject?: string;
    invitationMessage?: string;
    ticketTypeId?: number;
    tickets?: IssuedTicket[];
    /**
     * Groups the requests of one send (SAT-6231): requests with the same key
     * for the event are recorded as one sent invitation. At most 64 characters.
     */
    sendKey?: string;
    options?: {
        signal: AbortSignal;
    };
};

export const inviteEventGuests =
    (urlArg: URL, getJwt: func_GetJwt) =>
    async (args: InviteEventGuestsArgs): Promise<EventInvitationResult | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/invite/contacts`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify({
                contacts: args.contacts,
                emailSubject: args.emailSubject,
                invitationMessage: args.invitationMessage,
                ticketTypeId: args.ticketTypeId,
                tickets: args.tickets,
                sendKey: args.sendKey,
            }),
            signal: args.options?.signal,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventInvitationResult>(response);
    };

export type InviteEventGuestsCSVArgs = {
    eventId: number;
    file: File;
    emailSubject?: string;
    invitationMessage?: string;
    ticketTypeId?: number;
    /**
     * Issue a complimentary ticket of `ticketTypeId` instead of only inviting to
     * it (SAT-5768). Omitted, the backend defaults it to `true` whenever
     * `ticketTypeId` is present; pass `false` to invite without issuing. `true`
     * without a `ticketTypeId` is rejected with a 400.
     */
    issueTickets?: boolean;
    /**
     * Groups the requests of one send (SAT-6231): requests with the same key
     * for the event are recorded as one sent invitation. At most 64 characters.
     */
    sendKey?: string;
    options?: {
        signal: AbortSignal;
    };
};

export const inviteEventGuestsCSV =
    (urlArg: URL, getJwt: func_GetJwt) =>
    async (args: InviteEventGuestsCSVArgs): Promise<EventInvitationResult | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/invite/csv`;

        // Content-Type is left unset on purpose: the browser has to add the
        // multipart boundary itself.
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const formData = new FormData();
        formData.append("file", args.file);
        if (args.emailSubject) {
            formData.append("emailSubject", args.emailSubject);
        }
        if (args.invitationMessage) {
            formData.append("invitationMessage", args.invitationMessage);
        }
        if (args.ticketTypeId !== undefined) {
            formData.append("ticketTypeId", String(args.ticketTypeId));
        }
        if (args.issueTickets !== undefined) {
            formData.append("issueTickets", String(args.issueTickets));
        }
        if (args.sendKey) {
            formData.append("sendKey", args.sendKey);
        }

        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: formData,
            signal: args.options?.signal,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventInvitationResult>(response);
    };

export enum EventTicketStatus {
    Active = "active",
    Used = "used",
    Refunded = "refunded",
    Cancelled = "cancelled",
    Reissued = "reissued",
}

export interface UpdateEventTicketStatusPayloadType {
    status: EventTicketStatus;
    /** The event being checked in for: the api refuses (400) a ticket of another event. */
    eventId?: number;
}

export const updateEventTicketStatus = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    ticketId: number,
    payload: UpdateEventTicketStatusPayloadType,
): Promise<EventTicketType | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/tickets/${ticketId}/checkin`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventTicketType>(response);
};

export type CancelEventTicketArgs = {
    ticketId: number;
};

export type CancelEventTicketResponse = {
    success: boolean;
    message: string;
};

/**
 * Cancels one of the caller's own tickets, without a refund. Only the ticket's holder can;
 * the ticket must be active and the event not started. A 409 means it is the last active
 * ticket of the registration: cancel the registration (RSVP) instead.
 */
export const cancelOwnEventTicket = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    { ticketId }: CancelEventTicketArgs,
): Promise<CancelEventTicketResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/tickets/${ticketId}/cancel-own`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<CancelEventTicketResponse>(response);
};

export const cancelEventTicket = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    { ticketId }: CancelEventTicketArgs,
): Promise<CancelEventTicketResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/tickets/${ticketId}/cancel`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<CancelEventTicketResponse>(response);
};

export type RefundEventTicketArgs = {
    ticketId: number;
    amount: number;
    reason?: string;
    lightningAddress?: string;
};

export type RefundEventTicketResponse = RefundOrderResponse;

export const refundEventTicket = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    { ticketId, amount, reason, lightningAddress }: RefundEventTicketArgs,
): Promise<RefundEventTicketResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/tickets/${ticketId}/refund`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ amount, reason, lightningAddress }),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<RefundEventTicketResponse>(response);
};

export type ChangeTicketTypeArgs = {
    ticketId: number;
    ticketTypeId: number;
};

export type ChangeTicketTypeResponse = {
    success: boolean;
    message: string;
};

export const changeTicketType = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    { ticketId, ticketTypeId }: ChangeTicketTypeArgs,
): Promise<ChangeTicketTypeResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/tickets/${ticketId}/type`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({ ticketTypeId }),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<ChangeTicketTypeResponse>(response);
};

export type RegistrationQuestion = {
    label: string;
    required: boolean;
    answerType: AnswerType;
    options?: string[];
};

export enum AnswerType {
    AgreeCheck = "agree-check",
    Text = "text",
    LongText = "long-text",
    Url = "url",
    Email = "email",
    Phone = "phone",
    Npub = "npub",
    Insta = "insta",
    X = "x",
    Facebook = "facebook",
    LinkedIn = "linkedin",
    SingleSelect = "single-select",
    MultiSelect = "multi-select",
}

export enum DescriptionOrientation {
    VERTICAL = "vertical",
    HORIZONTAL = "horizontal",
}

export interface PromotionInput {
    name: string;
    discountPercentage: number;
    endDate?: string | null;
    maxQuantity?: number | null;
}

export interface PromotionResponse {
    id: number;
    name: string;
    discountPercentage: number;
    endDate?: string;
    maxQuantity?: number;
    redeemedQuantity: number;
    isActive: boolean;
    isExpired: boolean;
    remainingQuantity?: number;
    endsInText?: string;
}

export interface EventTicketType {
    id: number;
    calendarEventId: number;
    name: string;
    description: string;
    payWhatYouWant?: boolean;
    priceCurrency: PriceCurrency | null;
    priceAmount: number | null;
    sellCurrencies?: SellCurrency[] | null;
    priceSats: number | null;
    priceFiat: number | null;
    fiatCurrency?: string;
    maxCapacity: number | null;
    sellStartDate: string;
    sellEndDate: string;
    createdAt: string;
    // null for non-staff when the event hides its attendees (maxCapacity too).
    soldQuantity: number | null;
    // True when the ticket type has a maxCapacity and it is reached.
    isSoldOut?: boolean;
    totalFundsCollected: number;
    totalFundsCollectedFiat: number;
    /**
     * Event admins only: all of the ticket type's revenue in eventFiatCurrency (minor units), BTC
     * sales converted at the rate stored at checkout, add-ons left out. Gross of refunds, like the
     * event's overallEarningsFiat; absent when it couldn't be worked out.
     */
    totalFundsCollectedEventFiat?: number;
    eventFiatCurrency?: FiatCurrency;
    warning?: string;
    priceAmountForBTC?: number | null;
    isHidden: boolean;
    promotion?: PromotionResponse | null;
    /** Registration confirmation shown to guests of this ticket type instead of the event's. */
    rsvpConfirmationMessage?: EventRsvpConfirmationMessage | null;
}

export type FiatCurrency = Exclude<`${OrderCurrency}`, "BTC">;
export type PriceCurrency = "BTC" | FiatCurrency;
export type SellCurrency = "BTC" | FiatCurrency;

export interface GetEventTicketTypeResponse extends EventTicketType {
    id: number;
    soldQuantity: number | null;
    totalFundsCollected: number;
    requireApproval?: boolean;
}

export interface CreateTicketType {
    name: string;
    description: string;
    /**
     * Registration confirmation shown to guests of this ticket type instead of the event's.
     * On update, omit it to keep the stored one; an empty title clears it.
     */
    rsvpConfirmationMessage?: EventRsvpConfirmationMessage;
    maxCapacity: number | null;
    sellStartDate: string;
    sellEndDate: string;
    payWhatYouWant?: boolean;
    // Native pricing (scenarios 0-3)
    priceSats?: number | null;
    priceFiat?: number | null; // in cents
    // USD-based BTC pricing (scenarios 4-5)
    priceAmount?: number | null; // in cents
    priceCurrency?: PriceCurrency | null;
    priceAmountForBTC?: number | null; // in cents, for scenario 5
    sellCurrencies?: SellCurrency[] | null;
    isHidden?: boolean;
    promotion?: PromotionInput | null;
}

export const createEventTicketType = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    payload: CreateTicketType,
): Promise<EventTicketType | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/ticket-types`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventTicketType>(response);
};

export const updateEventTicketType = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    ticketTypeId: number,
    payload: Partial<EventTicketType> | Omit<EventTicketType, "id" | "soldQuantity">,
): Promise<EventTicketType | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/ticket-types/${ticketTypeId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventTicketType>(response);
};

export const deleteEventTicketType = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    ticketTypeId: number,
): Promise<{} | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/ticket-types/${ticketTypeId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{}>(response);
};

/**
 * Retrieve all ticket types for a calendar event.
 * Requires JWT auth because hidden ticket types are only returned for event admins.
 */
export const getEventTicketTypes = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<GetEventTicketTypeResponse[] | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/events/${eventId}/ticket-types`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GetEventTicketTypeResponse[]>(response);
};

/**
 * Retrieve a single ticket type by id.
 *
 * Unlike {@link getEventTicketTypes}, this route applies no `isHidden` filter,
 * so it returns hidden types to any authenticated caller — which is how a guest
 * invited to a hidden ticket type (SAT-5754) can see the one they were invited
 * to. Requires JWT auth. The backend responds 400 for an unknown id.
 */
export const getEventTicketType = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    ticketTypeId: number,
): Promise<GetEventTicketTypeResponse | null | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/events/ticket-types/${ticketTypeId}`;

    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GetEventTicketTypeResponse>(response);
};

export interface EventTicketPurchasePayload {
    /** May be empty when `addonOrders` has lines: an order of add-ons only creates no ticket or RSVP. */
    ticketTypeOrders: Array<{
        ticketTypeId: number;
        quantity: number;
        priceFiat?: number | null;
        paymentCurrency?: string; // "BTC" or "USD"
        priceSats?: number | null;
        payWhatYouWantAmount?: number;
    }>;
    rsvpData: {
        lightningAddress?: string;
        status: string;
        calendarEventId: number;
        registrationAnswers: any;
        event?: NostrEvent<NostrKind, Tag>;
    };
    /** Add-ons bought with the tickets, or on their own by a ticket holder. Coupons don't apply to them. */
    addonOrders?: AddonOrder[];
    /** Code of a ticket for the event, entitling the buyer to add-ons without holding a ticket themselves */
    ticketCode?: string;
    couponCode?: string;
    email: string;
    name: string;
    /**
     * BTC orders only. Selects which rail the order is minted on. Omitted is
     * treated as `"lightning"` by the backend.
     */
    paymentMethod?: TicketPaymentMethod;
    /**
     * On a gated event, or a full event with a waitlist, a paid order is not charged before
     * the guest is in: with this set it is taken without payment (`orderStatus`
     * `awaiting_approval`) and paid later with `payApprovalOrder`. Without it such an order
     * fails with 409. Ignored when no approval is needed.
     */
    deferPaymentUntilApproved?: boolean;
}

export type TicketPaymentMethod = "lightning" | "onchain";

export interface EventTicketPurchaseResponse {
    paymentId: string;
    orderId: number;
    paymentHash: string;
    paymentRequest: string;
    amount: number;
    currency: string;
    status: string;
    expiresAt: Date;
    paidAt: Date | null;
    expiredAt: Date | null;
    failedAt: Date | null;
    stripePublishableKey?: string;
    stripeClientSecret?: string;
    stripeAccountId?: string;
    /**
     * Set only for PayWay payments. The key is **absent** for Stripe and
     * Lightning — it is never `"stripe"` — so branch on `=== "payway"` and
     * never on `!== "stripe"`.
     */
    paymentProvider?: "payway";
    couponCode?: string | null;
    couponDiscountAmount?: number | null;
    tickets?: Array<{
        code: string;
        id: number;
        status: string;
        ticketTypeName: string;
    }>;
    /**
     * Rail the payment is currently on. Both rails live on the same payment
     * row; `switchTicketPaymentMethod` flips this and repoints `expiresAt`.
     */
    paymentMethod?: TicketPaymentMethod;
    /** Lightning invoice expiry (120 s). Independent of `expiresAt`. */
    lightningExpiresAt?: Date;
    /** On-chain address expiry (45 min). Independent of `expiresAt`. */
    onchainExpiresAt?: Date;
    /** One address per order, persisted — stable across polls. */
    onchainAddress?: string;
    /** `bitcoin:<address>?amount=<BTC decimal>` for the **full** amount. */
    onchainUri?: string;
    onchainTxId?: string;
    onchainConfirmations?: number;
    /**
     * Sats seen for the address. **Overwritten** per webhook, not accumulated.
     * Remaining is `amount - onchainReceivedSats`, computed client-side.
     */
    onchainReceivedSats?: number;
    orderItems?: Array<{
        /** 0 on an add-on line */
        ticketTypeId?: number;
        /** Empty on an add-on line */
        ticketTypeName?: string;
        /** Set on an add-on line */
        productId?: number;
        calendarEventAddonId?: number;
        productName?: string;
        quantity?: number;
        priceCurrency?: string;
        priceAmount?: number;
    }>;
    /**
     * Set on an order taken without payment until approval: `awaiting_approval` (no payment
     * yet; `rsvpStatus` requested or waitlisted), then `pending` with `paymentDueAt`.
     */
    orderStatus?: "awaiting_approval" | "pending" | "paid" | "cancelled" | "refunded";
    paymentDueAt?: string;
    rsvpStatus?: string;
}

export type CouponErrorCode =
    | "invalid_characters"
    | "invalid_coupon"
    | "expired_coupon"
    | "already_used"
    | "limit_exhausted"
    | "not_applicable"
    | "currency_mismatch"
    | "internal_error";

export interface CouponPreviewItemDiscount {
    ticketTypeId: number;
    discount: number;
    discountPercent?: number;
}

export interface CouponPreviewInput {
    couponCode: string;
    ticketTypeOrders: EventTicketPurchasePayload["ticketTypeOrders"];
    addonOrders?: AddonOrder[];
    ticketCode?: string;
    email?: string;
}

export type GetEventTicketStatusResponse = EventTicketPurchaseResponse;
export enum XPlatform {
    Web = "web",
    iOS = "ios",
    Android = "android",
}
export const purchaseEventTicket =
    (urlArg: URL, getJwt: func_GetJwt, getNostrSigner: func_GetNostrSigner) =>
    async (
        eventId: number,
        payload: EventTicketPurchasePayload,
        calendarEvent: {
            accountId: number;
            calendarEventId: number;
            dtag: string;
            pubkey: string;
        },
        xplatform?: XPlatform,
    ): Promise<EventTicketPurchaseResponse | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/events/${eventId}/order`;

        // The kind 31925 RSVP event is optional: the api records the RSVP either way.
        // Send the order without it when there is no signer, or when signing fails —
        // e.g. a read-only session (logged in with email/Google/Apple for an account
        // whose Nostr key the api doesn't store) can't sign, but can still register.
        // Orders of add-ons only make no RSVP, so nothing is signed for them.
        let event: NostrEvent | null = null;
        const signer = payload.ticketTypeOrders.length > 0 ? await getNostrSigner() : new Error("no tickets");
        if (!(signer instanceof Error)) {
            const aTag = `${NostrKind.Calendar_Time}:${calendarEvent.pubkey}:${calendarEvent.dtag}`;
            const signed = await prepareNostrEvent(signer, {
                kind: 31925 as NostrKind,
                content: "",
                tags: [
                    ["a", aTag],
                    ["d", generateUUID()],
                    ["status", payload.rsvpData.status],
                ],
            });
            if (signed instanceof Error) {
                console.warn(
                    "purchaseEventTicket: could not sign the RSVP event, ordering without it",
                    signed,
                );
            } else {
                event = signed;
            }
        }

        const jwtToken = getJwt();
        const headers = new Headers();
        headers.set("Content-Type", "application/json");

        if (jwtToken) {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        if (xplatform) {
            headers.set("X-Platform", xplatform);
        }

        if (event) {
            payload.rsvpData = { ...payload.rsvpData, event };
        }

        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventTicketPurchaseResponse>(response);
    };

export const getEventTicketPaymentStatus = (urlArg: URL) =>
async (
    paymentId: string,
): Promise<GetEventTicketStatusResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/payments/${paymentId}/status`;

    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GetEventTicketStatusResponse>(response);
};

export const switchTicketPaymentMethod = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: {
        paymentId: string;
        paymentMethod: TicketPaymentMethod;
    },
): Promise<EventTicketPurchaseResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/payments/${args.paymentId}/method`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ paymentMethod: args.paymentMethod }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventTicketPurchaseResponse>(response);
};

/**
 * Starts, or resumes, the payment of the caller's ticket order that waited for approval, once
 * they're in and before its `paymentDueAt`. Returns the payment like `purchaseEventTicket`;
 * `paymentMethod` picks the rail of a BTC order. 409 when the order isn't awaiting payment.
 */
export const payApprovalOrder = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: {
        paymentId: string;
        paymentMethod?: TicketPaymentMethod;
    },
    xplatform?: XPlatform,
): Promise<EventTicketPurchaseResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/payments/${args.paymentId}/pay`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }
    if (xplatform) {
        headers.set("X-Platform", xplatform);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(args.paymentMethod ? { paymentMethod: args.paymentMethod } : {}),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventTicketPurchaseResponse>(response);
};

/**
 * Walks away from the caller's unpaid ticket order (SAT-6227): event details stop returning it
 * as `userOrder`, so the event page offers "Get Tickets" again instead of "Complete payment".
 * The order stays pending, so a payment that still arrives issues the ticket. Responds 204, so
 * this yields `{}`. 409 once sats reached the order's address, or when it isn't awaiting
 * payment (paid, closed, or an approved order); 404 when it isn't the caller's.
 */
export const dismissTicketOrder =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { paymentId: string }): Promise<unknown | Error> => {
        const jwtToken = getJwt();
        if (!jwtToken) {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/payments/${args.paymentId}/dismiss`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, { method: "POST", headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse(response);
    };

export const assignTicketToRSVP = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    ticketTypeId: number,
    rsvpId: number,
): Promise<{ success: boolean; message: string } | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/rsvps/${rsvpId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }
    const payload = {
        ticketTypeId,
    };

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<{ success: boolean; message: string } | Error>(response);
};

export type AddTicketToRsvpArgs = {
    rsvpId: number;
    ticketTypeId: number;
};

export type AddTicketToRsvpResponse = {
    success: boolean;
    message: string;
};

export const addTicketToRsvp = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    { rsvpId, ticketTypeId }: AddTicketToRsvpArgs,
): Promise<AddTicketToRsvpResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/rsvps/${rsvpId}/tickets`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ ticketTypeId }),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<AddTicketToRsvpResponse>(response);
};

export const removeTicketFromUser = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    rsvpId: number,
): Promise<{ success: boolean; message: string } | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/tickets/${rsvpId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<{ success: boolean; message: string } | Error>(response);
};

export type RefundTIcketsInRsvpArgs = {
    rsvpId: number;
    amount: number;
    markAsNotGoing: boolean;
    reason?: string;
};

export type RefundTicketsInRsvpResponse = {
    markedAsNotGoing: boolean;
    refundedTickets: number;
    refunds: RefundOrderResponse[];
};

export const refundTicketsInRsvp = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    { rsvpId, amount, markAsNotGoing, reason }: RefundTIcketsInRsvpArgs,
): Promise<RefundTicketsInRsvpResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/rsvps/${rsvpId}/refund`;
    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ amount, markAsNotGoing, reason }),
    });

    if (response instanceof Error) {
        return response;
    }
    return handleResponse<RefundTicketsInRsvpResponse>(response);
};

// Same values as OrderCurrency; aliased so a new currency is added in one place.
export const Currency = OrderCurrency;
export type Currency = OrderCurrency;

export interface CurrencyEarnings {
    currency: Currency;
    totalEarnings: number; // Total from all paid orders
    availableBalance: number; // Available to withdraw = earnings - withdrawn - pending withdrawals - refunded
    pendingBalance: number; // Orders awaiting payment
    totalWithdrawn: number; // Total withdrawn to date
    pendingWithdrawals: number; // Withdrawals being processed
    totalRefunded: number; // Total refunded to customers
    pendingRefunds: number; // Refunds being processed
    ticketsSold: number;
    // Sats/cents moved through the event wallet outside of ticket sales
    // (manual receives and sends). Absent on older deploys.
    walletReceived?: number;
    walletSent?: number;
    // Satlantis platform fees charged on this rail's paid orders, in the rail's
    // smallest unit (cents for fiat, sats for BTC). This is the platform cut
    // ONLY — the payment processor's own fee is not included, so the organizer's
    // take-home is NOT `totalEarnings - platformFees`. For the full split
    // (platform fee, processor fee, net) see the per-order `payment.platformFee`
    // breakdown on GET /secure/orders/{orderId}/history.
    // Older orders predate fee tracking and contribute 0.
    platformFees?: number;
    // The payment processor's own cut (Stripe), aggregated the same way
    // `platformFees` is. NOT in the api-dev payload yet — the figure currently
    // only exists per order, as `payment.platformFee.processorFeeAmount` on
    // GET /secure/orders/{orderId}/history. Declared so the "Merchant Fees"
    // line lights up on its own once the backend starts sending it.
    processorFees?: number;
    // This rail's share of the platform fees Satlantis paid back to the host
    // outside the platform: offline reimbursements are split between the fiat
    // and Bitcoin rails in proportion to the platform fees charged on each.
    // Same unit as `platformFees`. Absent on apis from before SAT-6192.
    platformFeesReimbursed?: number;
    // The rate behind `platformFees`, as a percentage (2.9 for Starter's 2.9%).
    // Also not in the api-dev payload yet, and also only available per order
    // (`payment.platformFee.platformFeePercent`). The rate is plan-dependent —
    // Growth and Pro are 0% — so the UI cannot safely assume one.
    platformFeePercent?: number;
    // Paid tickets cancelled without a refund: their money is still in
    // `totalEarnings` and `availableBalance`. The amount is their price in the
    // rail's smallest unit. Absent on older deploys.
    cancelledUnrefundedTickets?: number;
    cancelledUnrefundedAmount?: number;
    // Bitcoin only. Sats received on on-chain ticket payments that never became
    // a ticket (underpaid and expired, or paid after expiry), less any refund of
    // that order. In `totalEarnings` and `availableBalance`, since the sats are
    // in the wallet, but the host has not earned them. Absent on older deploys.
    unissuedReceivedAmount?: number;
    // Bitcoin only. Sats received above the invoiced amount on settled on-chain
    // ticket payments. In `totalEarnings` and `availableBalance`, but not earned.
    // Absent on older deploys.
    overpaidAmount?: number;
}

export interface EventFinancialsSummaryResponse {
    overallEarningsFiat: number; // Total earnings converted to fiat
    fiatCurrency: FiatCurrency;
    btc: CurrencyEarnings; // BTC/Lightning earnings breakdown
    fiat: CurrencyEarnings; // Fiat/Stripe earnings breakdown
    totalTicketsSold: number; // Number of tickets sold
    // Paid tickets cancelled without a refund, across currencies. Absent on older deploys.
    totalCancelledUnrefundedTickets?: number;
    // Legacy/aggregate fields
    totalEarnings: number; // Total from all paid orders
    availableBalance: number; // Available to withdraw
    currency: Currency;
    // Add-on sales already counted in the earnings above, per product and payment
    // currency, largest revenue first. Absent on older deploys.
    addonSales?: AddonSalesSummary[];
    // Taken offline at the door (cash and the like), per currency. In
    // `overallEarningsFiat` but not in the `btc` or `fiat` balances, since it never
    // reached the event wallet or Stripe. Absent on older deploys.
    offlineSales?: OfflineSalesSummary[];
}

/** What an event sold of one product in one payment currency. */
export interface AddonSalesSummary {
    productId: number;
    productName: string;
    currency: string;
    unitsSold: number;
    unitsHandedOver: number;
    /** Units in refunds that haven't failed */
    unitsRefunded: number;
    /** Gross: units sold × price each, in sats or fiat minor units */
    revenue: number;
    /** Completed refunds of these lines, same unit as `revenue` */
    refundedAmount: number;
}

/** What an event took offline in one currency, in sats or fiat minor units. */
export interface OfflineSalesSummary {
    currency: string;
    amount: number;
    orders: number;
}

export const getEventFinancialsSummary = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: string,
): Promise<EventFinancialsSummaryResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/financials/summary`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventFinancialsSummaryResponse>(response);
};

// ---- Event analytics (GET /secure/events/{id}/analytics) ----
// Amounts are integers in minor units of their currency (BTC → sats, PYG → whole
// units). Percent fields are 0–100, or null when the denominator is 0. Times are
// RFC3339 UTC; day and hour buckets are labelled in the event timezone.

/** "full" for a Growth/Pro event owner's event (or a platform admin); "basic" otherwise. */
export type EventAnalyticsAccess = "basic" | "full";

/** Ticket counts per category. Every ticket has exactly one category. */
export interface EventAnalyticsCategories {
    paid: number;
    paidDiscounted: number;
    freeRegistration: number;
    freeViaCode: number;
    complimentary: number;
}

export interface EventAnalyticsOverview {
    /** Active, used, cancelled and refunded tickets (reissued excluded) */
    ticketsIssued: number;
    /** Active and used tickets */
    validTickets: number;
    cancelledTickets: number;
    refundedTickets: number;
    /** Tickets with status used */
    checkedIn: number;
    /** checkedIn / validTickets */
    attendanceRate: number | null;
    /** null until the event has ended */
    noShowRate: number | null;
    /** Valid tickets only; sums to validTickets */
    categories: EventAnalyticsCategories;
    checkedInByCategory: EventAnalyticsCategories;
}

export interface EventAnalyticsAmount {
    amount: number;
    currency: string;
}

/** Money for one charge currency. Never summed across currencies. */
export interface EventAnalyticsMoney {
    currency: string;
    /** Undiscounted price of the paid tickets */
    faceValue: number;
    discounts: number;
    /** Sum of price_each of ticket lines on paid/refunded orders */
    grossTicketRevenue: number;
    /** Order-level, add-ons included */
    paymentsReceivedOnline: number;
    paymentsReceivedOffline: number;
    /** Add-on part of the payments received */
    addonRevenue: number;
    refunded: number;
    /** online + offline − refunded */
    netCollected: number;
    paidOrders: number;
    paidTickets: number;
    /** grossTicketRevenue / paidTickets, null if no paid tickets */
    averagePaidTicket: number | null;
    /** BTC row only: fiat equivalent of sats-paid tickets priced in fiat */
    approxFiat: EventAnalyticsAmount | null;
}

export interface EventAnalyticsTicketTypeRevenue {
    currency: string;
    grossTicketRevenue: number;
    discounts: number;
}

export interface EventAnalyticsTicketType {
    ticketTypeId: number;
    name: string;
    hidden: boolean;
    issued: number;
    valid: number;
    cancelled: number;
    refunded: number;
    checkedIn: number;
    attendanceRate: number | null;
    categories: EventAnalyticsCategories;
    revenue: EventAnalyticsTicketTypeRevenue[];
}

export type EventAnalyticsCodeKind = "coupon" | "promotion";

/** A coupon or per-ticket-type promotion used by at least one issued ticket. */
export interface EventAnalyticsCode {
    kind: EventAnalyticsCodeKind;
    id: number;
    /** Coupon code, or "<ticket type> promo −20%" */
    label: string;
    ticketsIssued: number;
    validTickets: number;
    checkedIn: number;
    attendanceRate: number | null;
    discounts: EventAnalyticsAmount[];
    revenue: EventAnalyticsAmount[];
}

export interface EventAnalyticsSegment {
    valid: number;
    checkedIn: number;
    attendanceRate: number | null;
}

export interface EventAnalyticsSegments {
    /** Valid tickets by purchase channel */
    channel: {
        online: EventAnalyticsSegment;
        door: EventAnalyticsSegment;
    };
    /** Valid tickets by holder: returning = checked in at an earlier event of the same owner or official calendar */
    audience: {
        new: EventAnalyticsSegment;
        returning: EventAnalyticsSegment;
    };
}

export interface EventAnalyticsSalesDay {
    /** YYYY-MM-DD in the event timezone */
    date: string;
    tickets: number;
    cumulative: number;
    /** `tickets` split by ticket type, by rank; types without tickets that day are left out */
    byType?: EventAnalyticsSalesDayType[];
}

export interface EventAnalyticsSalesDayType {
    ticketTypeId: number;
    tickets: number;
}

export interface EventAnalyticsCheckinHour {
    /** Start of the hour, RFC3339 with the event timezone offset */
    hour: string;
    checkins: number;
}

export interface EventAnalyticsResponse {
    access: EventAnalyticsAccess;
    eventEnded: boolean;
    timezone: string;
    generatedAt: string;
    overview: EventAnalyticsOverview;
    /** One row per charge currency, largest gross ticket revenue first */
    money: EventAnalyticsMoney[];
    /** Same as the financials summary's overallEarningsFiat; null if no revenue */
    estimatedTotal: EventAnalyticsAmount | null;
    // Only when access is "full"
    ticketTypes?: EventAnalyticsTicketType[];
    codes?: EventAnalyticsCode[];
    segments?: EventAnalyticsSegments;
    salesByDay?: EventAnalyticsSalesDay[];
    checkinsByHour?: EventAnalyticsCheckinHour[];
}

/** Ticket, money, code and attendance figures for an event's organizers and admins. */
export const getEventAnalytics = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: { eventId: number },
): Promise<EventAnalyticsResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/analytics`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventAnalyticsResponse>(response);
};

export type EventPaymentKind = "payment" | "refund" | "reimbursement";

/**
 * One row of an event's payments list: a ticket payment in any currency, a refund of one, or
 * platform fees Satlantis paid back to the host offline (kind "reimbursement": method "offline",
 * status "completed", orderId 0, no buyer).
 */
export interface EventPayment {
    /** The ticket payment id (kind "payment"), the refund id (kind "refund") or the reimbursement id (kind "reimbursement"). */
    id: number;
    kind: EventPaymentKind;
    orderId: number;
    orderCode: string;
    /** stripe, lightning, onchain or offline for payments; the refund method for refunds. */
    method: string;
    /** Minor unit of `currency`: cents for fiat, sats for BTC. */
    amount: number;
    currency: string;
    /** Refunds only, same unit as `amount`. */
    fee: number;
    /** Set when a sats row was for fiat-priced tickets: the amount in `fiatCurrency` (minor units) at the rate the order was paid at. */
    fiatAmount?: number;
    fiatCurrency?: string;
    status: string;
    timestamp: string;
    buyer: {
        accountId: number | null;
        username: string | null;
        displayName: string | null;
        picture: string | null;
        npub: string | null;
        lightningAddress: string | null;
        identifier: string;
    } | null;
    items?: {
        ticketTypeId: number;
        ticketTypeName: string;
        quantity: number;
        priceEach: number;
    }[];
    reason?: string;
}

export interface EventPaymentsResponse {
    payments: EventPayment[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
}

/** Paginated ticket payments and refunds of an event, in every currency. Organizer, cohosts or admin. */
export const getEventPayments = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: { eventId: number; page?: number; limit?: number },
): Promise<EventPaymentsResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/payments`;
    url.searchParams.set("page", String(args.page ?? 1));
    url.searchParams.set("limit", String(args.limit ?? 20));

    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    const jwtToken = getJwt();
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, { method: "GET", headers });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventPaymentsResponse>(response);
};

/**
 * Withdrawal status enum with
 */
export enum WithdrawalStatus {
    /** Withdrawal created, payment not initiated */
    Pending = "pending",
    /** Lightning payment in progress (IN_FLIGHT) */
    Processing = "processing",
    /** Payment successful, funds transferred */
    Completed = "completed",
    /** Payment failed, funds remain in wallet */
    Failed = "failed",
    /** Withdrawal cancelled */
    Cancelled = "cancelled",
}

export interface EventFinancialsWithdrawalResponse {
    id: number;
    calendarEventId: number;
    accountId: number;
    amount: number;
    currency: string;
    fee: number;
    netAmount: number;
    status: WithdrawalStatus;
    withdrawalMethod: string;
    destinationAddress: string;
    requestedAt: string;
    processingStartedAt: string;
    completedAt: string | null;
    failedAt: string | null;
    failureReason: string | null;
}

export interface EventTicketWithdrawalFeeResponse {
    fee: number;
    maxWithdrawableAmount: number;
}

export const getEventFinancialsWithdrawalStatus = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    withdrawalId: number,
): Promise<EventFinancialsWithdrawalResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/wallet/withdrawals/${withdrawalId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventFinancialsWithdrawalResponse>(response);
};

export interface EventFinancialsWithdrawalFeeEstimationsResponse {
    fee: number;
    maxWithdrawableAmount: number;
}

export const getEventFinancialsWithdrawalFeeEstimations = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    lightningAddress: string,
    amount: number,
): Promise<EventFinancialsWithdrawalFeeEstimationsResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/wallet/withdrawals/fee-estimations`;
    url.searchParams.set("lightning_address", lightningAddress);
    url.searchParams.set("amount", amount.toString());

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventFinancialsWithdrawalFeeEstimationsResponse>(response);
};

export const getEventTicketWithdrawalFee = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    params: { eventId: number; lightningAddress: string; amount: number },
): Promise<EventTicketWithdrawalFeeResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${params.eventId}/wallet/withdrawals/fee-estimations`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const queryString = `lightning_address=${params.lightningAddress}&amount=${params.amount}`;
    const finalUrl = `${url.origin}${url.pathname}?${queryString}`;

    const response = await safeFetch(finalUrl, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<EventTicketWithdrawalFeeResponse>(response);
};

export const postEventFinancialsWithdraw = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    params: {
        eventId: number;
        amount: number;
        lightningAddress: string;
    },
): Promise<EventFinancialsWithdrawalResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${params.eventId}/wallet/withdraw`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const { eventId: _eventId, ...payload } = params;

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<EventFinancialsWithdrawalResponse>(response);
};

export interface UserEventsContactsResponse {
    contacts: AccountDTO[];
    accepted?: AccountDTO[];
    declined?: AccountDTO[];
    tentative?: AccountDTO[];
    waitlisted?: AccountDTO[];
    requested?: AccountDTO[];
    rejected?: AccountDTO[];
    invited?: AccountDTO[];
}

/**
 * GET /secure/user/events/images
 * Returns URLs of images from previous events for which the authenticated user
 * is an organizer (owner or cohost). Ordered from most recent to oldest,
 * deduplicated, and limited to 20 by default.
 *
 * @param offset Optional offset for pagination.
 * @param limit  Optional limit (defaults to 20).
 * @returns Promise<string[] | Error> Array of image URLs.
 */
export const getUserEventsImages = (urlArg: URL, getJwt: () => string) => async () => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/events/images`;
    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, { headers });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<string[]>(response);
};

/**
 * GET /secure/user/events/contacts
 * Returns the list of attendees (RSVP accepted) of past events for which the
 * authenticated user was the owner or a cohost.
 *
 * Optional query params (all are part of the `args` object):
 * @param fromEventId Filter: only include attendees who attended this source event.
 * @param forEventId  Partition: move any attendees who already RSVPed to this target event
 *                    into `accepted` or `declined`; if omitted, everyone stays under `contacts`.
 *
 * @returns Promise<UserEventsContactsResponse | Error>
 */
export const getEventsContacts =
    (urlArg: URL, getJwt: () => string) => async (args: { fromEventId?: number; forEventId?: number }) => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/events/contacts`;
        if (args.fromEventId !== undefined) {
            url.searchParams.set("fromEventId", args.fromEventId.toString());
        }
        if (args.forEventId !== undefined) {
            url.searchParams.set("forEventId", args.forEventId.toString());
        }

        const jwtToken = getJwt();
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const response = await safeFetch(url, { headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<UserEventsContactsResponse>(response);
    };

export type GetEventUserFinancialTimelineArgs = {
    eventId: number;
    accountId: number;
};

export const getEventUserFinancialTimeline = (urlArg: URL, getJwt: func_GetJwt) => {
    return async (args: GetEventUserFinancialTimelineArgs) => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/accounts/${args.accountId}/timeline`;

        const jwtToken = getJwt();
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });

        if (response instanceof Error) {
            return response;
        }

        return handleResponse<EventUserTimeline>(response);
    };
};

export const getCalendarEventTags = (urlArg: URL) =>
async (
    search: string,
) => {
    const url = copyURL(urlArg);
    url.pathname = `/events/tags`;

    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    url.searchParams.set("search", search);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventTag[]>(response);
};

/**
 * This endpoint uses AI inference which typically takes 3-5 seconds to return results.
 * Please implement a loading state and consider adding a timeout mechanism (e.g., 10 seconds). Avoid calling this endpoint frequently.
 * The endpoint calls Gemini to obtain recommendation results.
 */
export const getRecommendedCalendarEventTags = (urlArg: URL) =>
async (
    eventInfo: string,
) => {
    const url = copyURL(urlArg);
    url.pathname = `/events/tags/recommended`;

    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    url.searchParams.set("eventInfo", eventInfo);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventTag[]>(response);
};

export interface GenerateAiEventDescriptionPayload {
    prompt: string;
    title: string;
    time: {
        start: string;
        end: string;
        timezone: string;
    };
    googleId?: string;
    existingDescription?: string;
}

export interface GenerateAiEventDescriptionResponse {
    description: string;
    generatedDescription?: string;
    summary?: string;
}

export const generateAiEventDescription = (urlArg: URL, getJwt?: func_GetJwt) =>
async (
    payload: GenerateAiEventDescriptionPayload,
): Promise<GenerateAiEventDescriptionResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/ai-description`;

    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (getJwt) {
        const jwtToken = getJwt();
        if (jwtToken !== "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GenerateAiEventDescriptionResponse>(response);
};

export const createCalendarEventTag = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    tagName: string,
) => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/tags`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const payload = { name: tagName };

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventTag>(response);
};

export type GetAccountEventTIcketsArgs = {
    page?: number; // @default 1
    limit?: number; // @default 10
    /** upcoming (default): events not ended yet, soonest first; past: ended events, most recent first. */
    period?: "upcoming" | "past";
};

export type GetAccountEventTicketResponse = {
    items: AccountEventTicket[];
    total: number;
    page: number;
    limit: number;
};

export const getAccountEventTickets = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args?: GetAccountEventTIcketsArgs,
) => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/tickets`;

    const jwtToken = getJwt();
    const headers = new Headers();

    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    if (args?.page) {
        url.searchParams.set("page", args.page.toString());
    }
    if (args?.limit) {
        url.searchParams.set("limit", args.limit.toString());
    }
    if (args?.period) {
        url.searchParams.set("period", args.period);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<GetAccountEventTicketResponse>(response);
};

export const getEventCoupons = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<GetEventCouponsResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${eventId}/coupons`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GetEventCouponsResponse>(response);
};

// GET /secure/plans/coupons — platform admins only; every plan-scoped coupon, bucketed.
export const getPlanCoupons =
    (urlArg: URL, getJwt: func_GetJwt) => async (): Promise<GetEventCouponsResponse | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/plans/coupons`;

        const jwtToken = getJwt();
        const headers = new Headers();
        if (jwtToken) {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        const response = await safeFetch(url, { method: "GET", headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<GetEventCouponsResponse>(response);
    };

export const createEventCoupon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    payload: CreateCouponPayload,
): Promise<CalendarEventCoupon | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/coupons`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventCoupon>(response);
};

export const updateEventCoupon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    couponId: number,
    payload: Partial<CreateCouponPayload>,
): Promise<CalendarEventCoupon | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/coupons/${couponId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventCoupon>(response);
};

export const deleteEventCoupon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    couponId: number,
): Promise<void | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/coupons/${couponId}`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
};

export const getEventCouponByCode = (urlArg: URL) =>
async (
    eventId: number,
    couponCode: string,
): Promise<CalendarEventCoupon | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/events/${eventId}/coupons/${couponCode}`;

    const response = await safeFetch(url, {
        method: "GET",
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<CalendarEventCoupon>(response);
};

export const previewEventCoupon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    payload: CouponPreviewPayload,
): Promise<CouponPreviewResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/events/${eventId}/coupon/preview`;

    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });

    if (response instanceof Error) {
        return response;
    }

    return handleResponse<CouponPreviewResponse>(response);
};
