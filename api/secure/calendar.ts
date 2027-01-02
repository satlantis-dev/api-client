import { type NostrEvent, NostrKind, prepareNostrEvent } from "@blowater/nostr-sdk";
import {
    copyURL,
    generateUUID,
    handleResponse,
    handleSafeResponse,
    handleStringResponse,
} from "../../helpers/_helper.ts";
import { safeFetch } from "../../helpers/safe-fetch.ts";
import {
    type Account,
    type AccountCalendarRole,
    type Calendar,
    type CalendarEvent,
    type CalendarEventNote,
    type CalendarEventSubmission,
    type func_GetJwt,
    type func_GetNostrSigner,
    type SearchAccountDTO,
} from "../../sdk.ts";
import type { AnswerType } from "../events.ts";
import type { Note } from "../note.ts";
import type { AccountDTO, PublicAccount } from "../../models/account.ts";
import type { CalendarEventType } from "../../models/calendar.ts";
import type { BackgroundTextureSlug, FontStyleSlug } from "../../models/community.ts";
import type { CalendarEventTag } from "../../models/event.ts";
import { createSecureUrl } from "../../helpers/util.ts";
import type { CalendarEventTicketOrderPayment } from "../../models/ticketing.ts";
import type {
    AnnouncementRecipient,
    CalendarDTO,
    CalendarEventAnnouncement,
    CalendarEventCohostRole,
    CalendarEventSpeaker,
    Cohost,
    EventDiscussionReactionResponse,
} from "../../models/calendar.ts";

// https://github.com/satlantis-dev/api/blob/dev/shared/models.go#L17
export interface PlaceCalendarEventPost {
    event: NostrEvent;
    placeId?: number;
    contactEmail?: string;
    isUnlisted?: boolean;
    isHidingAttendees?: boolean;
    isHidingLocation?: boolean;
    isOnline?: boolean;
    // Defaults to false. When true, `externalWebsite` (http(s) URL) is required and stored as `website`.
    isExternallyManaged?: boolean;
    externalWebsite?: string;
}

/**
 * A single cohost invitation entry.
 *
 * Each entry must supply EITHER `email` OR `npub` — never both.
 *
 * - email: account is created if none exists for the email; invitee
 *   receives a magic-link invitation email.
 * - npub: account must already exist. If the invitee's `firstSeen` is
 *   null the invitation is auto-accepted and a Nostr DM with app
 *   download instructions is sent; otherwise an in-app notification is
 *   created for manual acceptance.
 *
 * `displayName` / `picture` are used by the email branch when a new
 * account is created for the invitee.
 */
export type CalendarEventCohostInvite =
    | { email: string; displayName: string; picture: string; type?: CalendarEventCohostRole }
    | { npub: string; displayName: string; picture: string; type?: CalendarEventCohostRole };

export interface PlaceCalendarEventInviteCohostViaEmail {
    calendarEventId: number;
    cohosts: CalendarEventCohostInvite[];
}

export interface CalendarEventCohostsByRole {
    admin?: Cohost[];
    staff?: Cohost[];
}

export interface PlaceCalendarEventPut {
    event: NostrEvent;
    calendarEventId: number;
    contactEmail?: string;
    isHidingAttendees?: boolean;
    isHidingLocation?: boolean;
    isUnlisted?: boolean;
    isOnline?: boolean;
    // Omitted keeps the existing flag. True without `externalWebsite` keeps the existing `website`.
    isExternallyManaged?: boolean;
    externalWebsite?: string;
}

export interface RespondCalendarEventCohostInvitationPut {
    calendarEventId: number;
    action: "accept" | "decline";
}

export interface UpdateCalendarEventCohostRolePut {
    calendarEventId: number;
    cohostId: number;
    type: CalendarEventCohostRole;
}

export interface RemoveCalendarEventCohostDelete {
    calendarEventId: number;
    cohostId: number;
}

export interface PlaceCalendarEventDelete {
    event: NostrEvent;
    placeCalendarEventId: number;
}

export interface CalendarEventNotePost {
    event: NostrEvent;
    calendarEventId: number;
    /** Also publish the comment to Nostr relays; the api refuses for members-only or unlisted events. */
    toNostr?: boolean;
}

/**
 * What GET /events/{id}/basic returns: the event's summary fields, without its nostr data
 * (dtag, atag, pubkey, tags, content…), RSVPs or notes.
 */
export interface CalendarEventSummary {
    id: number;
    accountId: number;
    account?: PublicAccount;
    title: string;
    summary: string;
    image: string;
    start: string;
    startTzId: string;
    end: string;
    endTzId: string;
    location: string;
    /** Name of the venue matching the event's Google place; absent when there is none or the location is hidden. */
    venueName?: string;
    googleId?: string;
    placeId: number | null;
    place?: { id: number; name: string; [key: string]: unknown };
    country?: Record<string, unknown>;
    typeId: number;
    type?: CalendarEventType;
    url: string;
    website: string;
    featured: boolean;
    isUnlisted: boolean;
    isHidingAttendees: boolean;
    isHidingLocation: boolean;
    isOnline: boolean;
    isExternallyManaged: boolean;
    officialCalendarId?: number;
    officialCalendar?: Calendar;
    attendeeCount: number;
    sampleAttendees?: PublicAccount[];
    knownAttendees?: PublicAccount[];
}

export const getEventById = (urlArg: URL) => async (args: { id: number }) => {
    const url = copyURL(urlArg);
    url.pathname = `/events/${args.id}/basic`;
    const response = await safeFetch(url);
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventSummary>(response);
};

/**
 * @deprecated The backing endpoint (`GET /secure/events/cohosts`) is obsolete.
 * Use `getAccountDTO` (public `GET /account/{input}`, input = npub/email/id)
 * instead — it returns the full AccountDTO including the account's email.
 */
export const searchAccountViaEmail =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { email: string }): Promise<SearchAccountDTO | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/cohosts`;
        url.searchParams.set("search", args.email);

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<SearchAccountDTO>(response);
    };

/** One entry per invited cohost, in request order; a failed invite doesn't fail the others. */
export interface CohostInviteResult {
    index: number;
    success: boolean;
    error: string;
}

export const sendCohostEmailInviteToCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: PlaceCalendarEventInviteCohostViaEmail) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/cohosts`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const body = JSON.stringify(args.cohosts);

        const response = await safeFetch(url, {
            method: "POST",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CohostInviteResult[]>(response);
    };

export const getCalendarEventCohosts =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarEventId: number }): Promise<Cohost[] | CalendarEventCohostsByRole | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/cohosts`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<Cohost[] | CalendarEventCohostsByRole>(response);
    };

export const updateCalendarEventCohostRole =
    (urlArg: URL, getJwt: () => string) =>
    async (args: UpdateCalendarEventCohostRolePut): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/cohosts/${args.cohostId}/role`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const response = await safeFetch(url, {
            method: "PUT",
            body: JSON.stringify({ type: args.type }),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

/**
 * Removes a cohost from a calendar event.
 *
 * `cohostId` is the id on the Cohost record (the row id), not the
 * cohost's accountId.
 */
export const removeCohostFromCalendarEvent =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarEventId: number; cohostId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/cohosts/${args.cohostId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "DELETE",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        // A 403/404/500 must come back as an Error, not as a silent success.
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const removeCalendarEventCohost = removeCohostFromCalendarEvent;

export type CalendarEventSpeakerInvite =
    | { email: string; displayName: string; picture: string }
    | { npub: string; displayName: string; picture: string };

export const getCalendarEventSpeakers =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarEventId: number }): Promise<CalendarEventSpeaker[] | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/speakers`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEventSpeaker[]>(response);
    };

export const inviteSpeakersToCalendarEvent = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    speakers: CalendarEventSpeakerInvite[];
}): Promise<CohostInviteResult[] | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/speakers`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        body: JSON.stringify(args.speakers),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CohostInviteResult[]>(response);
};

export const updateCalendarEventSpeaker = (urlArg: URL, getJwt: () => string) =>
async (
    args:
        & { calendarEventId: number; speakerId: number }
        & (
            | { notice: string; visible?: boolean }
            | { notice?: string; visible: boolean }
        ),
): Promise<CalendarEventSpeaker | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/speakers/${args.speakerId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify({ notice: args.notice, visible: args.visible }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventSpeaker>(response);
};

export const orderCalendarEventSpeakers = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    speakerIds: number[];
}): Promise<CalendarEventSpeaker[] | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/speakers/order`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify(args.speakerIds),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventSpeaker[]>(response);
};

export const respondCalendarEventSpeakerInvitation =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarEventId: number; action: "accept" | "decline" }): Promise<string | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/speakers`;
        url.searchParams.append("action", args.action);

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "PUT",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<string>(response);
    };

export const removeSpeakerFromCalendarEvent =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarEventId: number; speakerId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/speakers/${args.speakerId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "DELETE",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const deleteCalendarEventNote = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    noteId: number;
}) => {
    const url = createSecureUrl(urlArg, `/events/${args.calendarEventId}/notes/${args.noteId}`);

    const jwtToken = getJwt();
    const headers = new Headers();

    if (!jwtToken) return new Error("jwt token is empty");

    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });

    if (response instanceof Error) return response;
    return handleResponse<{}>(response);
};

export const postPlaceCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: PlaceCalendarEventPost) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "POST",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEvent>(response);
    };

/**
 * Create an event, add it to the calendar, and set that calendar as the
 * event's official calendar in one call. Requires edit permission on the
 * calendar (owner or contributor).
 */
export const createEventInCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: PlaceCalendarEventPost & { calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/events`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const { calendarId: _calendarId, ...eventInput } = args;
        const body = JSON.stringify(eventInput);

        const response = await safeFetch(url, {
            method: "POST",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEvent>(response);
    };

export interface UpdateEventInCalendarArgs {
    calendarId: number;
    eventId: number;
    featured?: boolean;
    membersOnly?: boolean;
    tierIdsOnly?: number[];
}

/**
 * Set an event's visibility within a calendar: restrict it to community
 * members and/or specific membership tiers (and/or mark it featured).
 * Requires edit permission on the calendar. Omitted fields are left
 * unchanged. Backend: PUT /secure/calendar/{calendarId}/event/{id}
 * (EventCalendarSettingsPayload); returns 204 No Content.
 */
export const updateEventInCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: UpdateEventInCalendarArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const body = JSON.stringify({
            featured: args.featured,
            membersOnly: args.membersOnly,
            tierIdsOnly: args.tierIdsOnly,
        });

        const response = await safeFetch(url, { method: "PUT", body, headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<Record<string, never>>(response);
    };

export interface EventInCalendarSettings {
    calendarId: number;
    calendarEventId: number;
    featured: boolean;
    membersOnly: boolean;
    tierIdsOnly?: number[];
}

/**
 * Get an event's visibility settings within a calendar (featured /
 * membersOnly / tierIdsOnly — the current values behind
 * updateEventInCalendar). Requires edit permission on the calendar.
 * Backend: GET /secure/calendar/{calendarId}/event/{id}.
 */
export const getEventInCalendarSettings =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number; eventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, { method: "GET", headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventInCalendarSettings>(response);
    };

/**
 * `options.markdown: true` says the caller reads and writes the description as Markdown. Without
 * it, when the stored description has Markdown, the api accepts the update but keeps the stored
 * description and summary, so a client that only sees plain text cannot flatten them.
 */
export const putUpdateCalendarEvent =
    (urlArg: URL, getJwt: () => string) =>
    async (args: PlaceCalendarEventPut, options?: { markdown?: boolean }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events`;
        if (options?.markdown) {
            url.searchParams.set("markdown", "true");
        }

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEvent>(response);
    };

export const relistCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/relist`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const unlistCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/unlist`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const unhideAttendeesCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/unhide-attendees`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const hideAttendeesCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/hide-attendees`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

/**
 * Sets the theme of an event's page. A null `themeId` clears it, so the event
 * inherits its community's theme (or the default).
 */
export const setEventTheme =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { eventId: number; themeId: number | null }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/theme`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify({ themeId: args.themeId });

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

/**
 * Sets the font style of an event's page. A null `fontStyle` clears it, so the event
 * inherits its community's style (or the default).
 */
export const setEventFontStyle =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { eventId: number; fontStyle: FontStyleSlug | null }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/font-style`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify({ fontStyle: args.fontStyle });

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

/**
 * Sets the heading of an event's speaker lineup, at most 40 characters. A null or empty
 * `speakersTitle` clears it back to "Speakers".
 */
export const setEventSpeakersTitle =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { eventId: number; speakersTitle: string | null }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/speakers-title`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify({ speakersTitle: args.speakersTitle });

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

/**
 * Sets the background texture of an event's page. A null `backgroundTexture` clears it, so the event
 * inherits its community's texture (or none).
 */
export const setEventBackgroundTexture = (urlArg: URL, getJwt: () => string) =>
async (
    args: { eventId: number; backgroundTexture: BackgroundTextureSlug | null },
): Promise<void | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/background-texture`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const body = JSON.stringify({ backgroundTexture: args.backgroundTexture });

    const response = await safeFetch(url, {
        method: "PUT",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    const result = await handleResponse<{}>(response);
    if (result instanceof Error) {
        return result;
    }
    return;
};

export const unhideLocationCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/unhide-location`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const hideLocationCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/hide-location`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const result = await handleResponse<{}>(response);
        if (result instanceof Error) {
            return result;
        }
        return;
    };

export const respondCalendarEventCohostInvitation =
    (urlArg: URL, getJwt: () => string) => async (args: RespondCalendarEventCohostInvitationPut) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/cohosts`;
        url.searchParams.append("action", args.action);

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify({ action: args.action });

        const response = await safeFetch(url, {
            method: "PUT",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<string>(response);
    };

export const postCalendarEventAnnouncementV2 = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    event: NostrEvent;
    toDiscussion: boolean;
    toEmail: boolean;
    toNostr: boolean;
    toNotification: boolean;
    emailSubject: string;
    emailRecipientIds: number[];
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const body = JSON.stringify(args);
    const response = await safeFetch(url, {
        method: "POST",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventAnnouncement>(response);
};

export const sendAnnouncementPreview = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
    email: string;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}/preview`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const body = JSON.stringify({ email: args.email });
    const response = await safeFetch(url, {
        method: "POST",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventNote>(response);
};

// getAnnouncement gets one announcement of an event: for a guest it was sent to
// (by email or notification), even when it isn't in the discussion, or for an
// event admin. Others get a 404 error. emailRecipientIds is null for guests.
export const getAnnouncement = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventAnnouncement>(response);
};

// setAnnouncementDiscussion shows a sent announcement in the event discussion,
// or hides it from there, without sending it again. Event admins only.
export const setAnnouncementDiscussion = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
    toDiscussion: boolean;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}/discussion`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify({ toDiscussion: args.toDiscussion }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventAnnouncement>(response);
};

// getAnnouncementDeliveries lists the guests an announcement was sent to, with
// email delivery/open and notification read status. Event admins only.
export const getAnnouncementDeliveries = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}/deliveries`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<AnnouncementRecipient[]>(response);
};

export const deleteAnnouncement = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventNote>(response);
};

export const putAnnouncementContent = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
    event: NostrEvent;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const body = JSON.stringify(args.event);
    const response = await safeFetch(url, {
        method: "PUT",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventAnnouncement>(response);
};

/**
 * Replaces the text of the caller's own comment or reply in an event's discussion with a newly
 * signed note. The note keeps its ID, reactions and replies, and gets `editedAt`. Not published
 * to Nostr. `noteId` is the note's own ID (as in the discussion reactions).
 */
export const putEventDiscussionNote = (urlArg: URL, getJwt: () => string) =>
async (args: {
    eventId: number;
    noteId: number;
    event: NostrEvent;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/discussion/notes/${args.noteId}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify({ event: args.event }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Note>(response);
};

// Owner or platform admin only; the new owner must be an accepted admin co-host. Use the client's
// transferCalendarEventOwnership, which also signs the cancellation. Responds 204 with no body,
// so handleResponse yields {}.
export const putCalendarEventOwner = (urlArg: URL, getJwt: () => string) =>
async (args: {
    eventId: number;
    /** Account of the new owner. */
    accountId: number;
    /** The owner's signed deletion request of the event on Nostr. */
    event?: NostrEvent;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.eventId}/owner`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");
    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify({ accountId: args.accountId, event: args.event }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse(response);
};

/** An event as the api wants it signed: anything changed in it makes the signed version refused. */
export type NostrEventDraft = {
    kind: number;
    content: string;
    tags: string[][];
};

// Event owner only.
export const getCalendarEventNostrDraft =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/nostr`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, { method: "GET", headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<NostrEventDraft>(response);
    };

// Event owner only. Responds 204 with no body, so handleResponse yields {}.
export const putCalendarEventNostrVersion =
    (urlArg: URL, getJwt: () => string) => async (args: { eventId: number; event: NostrEvent }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/nostr`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");
        const response = await safeFetch(url, {
            method: "PUT",
            body: JSON.stringify(args.event),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse(response);
    };

export const republishAnnouncement = (urlArg: URL, getJwt: () => string) =>
async (args: {
    calendarEventId: number;
    announcementId: number;
    body: {
        toDiscussion: boolean;
        toEmail: boolean;
        toNostr: boolean;
        toNotification: boolean;
        emailSubject: string;
        emailRecipientIds: number[];
    };
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/events/${args.calendarEventId}/announcements/${args.announcementId}/republish`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const body = JSON.stringify(args.body);
    const response = await safeFetch(url, {
        method: "POST",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEventAnnouncement>(response);
};

export const postCalendarEventNote =
    (urlArg: URL, getJwt: () => string) => async (args: CalendarEventNotePost) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/notes`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args);

        const response = await safeFetch(url, {
            method: "POST",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEventNote>(response);
    };

/**
 * Sets the caller's emoji reaction on a comment, announcement or reply in an event's discussion.
 * One reaction per note: another emoji replaces it, the same emoji removes it.
 */
export const postEventDiscussionReaction =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { eventId: number; noteId: number; event: NostrEvent }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/discussion/reactions`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify({ noteId: args.noteId, event: args.event }),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<EventDiscussionReactionResponse>(response);
    };

export const deletePlaceCalendarEvent =
    (urlArg: URL, getJwt: () => string) => async (args: PlaceCalendarEventDelete) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.placeCalendarEventId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args.event);

        const response = await safeFetch(url, {
            method: "DELETE",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<string>(response);
    };

export const deletePlaceCalendarEventById =
    (urlArg: URL, getJwt: () => string) => async (args: PlaceCalendarEventDelete) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.placeCalendarEventId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const body = JSON.stringify(args.event);

        const response = await safeFetch(url, {
            method: "DELETE",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<string>(response);
    };

export type EventRegistrationAnswer = {
    label: string;
    answerType: AnswerType;
    answer?: string | boolean | string[];
};

export type PostCalendarEventRSVPArgs = {
    response: "accepted" | "maybe" | "declined" | "tentative" | "waitlisted" | "requested";
    calendarEvent: {
        accountId: number;
        calendarEventId: number;
        dtag: string;
        pubkey: string;
    };
    registrationAnswers?: EventRegistrationAnswer[];
};

export const postCalendarEventRSVP =
    (urlArg: URL, getJwt: func_GetJwt, getSigner: func_GetNostrSigner) =>
    async (args: PostCalendarEventRSVPArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await getSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const uuid = generateUUID();
        const dTag = args.calendarEvent.dtag;
        const aTag = `${NostrKind.Calendar_Time}:${args.calendarEvent.pubkey}:${dTag}`;

        const event = await prepareNostrEvent(signer, {
            kind: 31925 as NostrKind,
            content: "",
            tags: [
                ["a", aTag],
                ["d", uuid],
                ["status", args.response],
            ],
        });
        if (event instanceof Error) {
            return event;
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/rsvps`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify({
                accountId: args.calendarEvent.accountId,
                calendarEventId: args.calendarEvent.calendarEventId,
                event,
                status: args.response,
                ...(args.registrationAnswers && Object.keys(args.registrationAnswers).length > 0 && {
                    registrationAnswers: {
                        answers: args.registrationAnswers,
                    },
                }),
            }),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<Account>(response);
    };

export const downloadCalendarEventAttendees =
    (urlArg: URL, getJwt: () => string) => async (args: { placeCalendarEventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.placeCalendarEventId}/attendees/csv`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export const downloadCalendarEventIcsFile =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarEventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.calendarEventId}/ics`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export type GetCalendarByIdArgs = {
    id: number;
};

export const getCalendarByID = (urlArg: URL, getJwt: func_GetJwt) => async (args: GetCalendarByIdArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/calendar/${args.id}`;

    // Optional auth: private calendars are only visible to permitted accounts
    const headers = new Headers();
    const jwtToken = getJwt();
    if (jwtToken != "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Calendar>(response);
};

export type GetCalendarsByAccountArgs = {
    npub: string;
};

export const getCalendarsByAccount =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: GetCalendarsByAccountArgs) => {
        const url = copyURL(urlArg);
        url.pathname = `/account/${args.npub}/calendars`;

        // Optional auth: private calendars are only returned to permitted accounts
        const headers = new Headers();
        const jwtToken = getJwt();
        if (jwtToken != "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });

        if (response instanceof Error) {
            return response;
        }

        return handleResponse<CalendarDTO[]>(response);
    };

export type GetAccountCalendarSubscriptionsArgs = {
    npub: string;
};

/** The public calendars an account is subscribed to; private calendars are left out. */
export const getAccountCalendarSubscriptions =
    (urlArg: URL) => async (args: GetAccountCalendarSubscriptionsArgs) => {
        const url = copyURL(urlArg);
        url.pathname = `/account/${args.npub}/calendar-subscriptions`;

        const response = await safeFetch(url);

        if (response instanceof Error) {
            return response;
        }

        return handleResponse<CalendarDTO[]>(response);
    };

export const getUserCalendars =
    (urlArg: URL, getJwt: func_GetJwt) => async (args?: { includeCommunityCalendars?: boolean }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendars`;
        if (args?.includeCommunityCalendars) {
            url.searchParams.set("includeCommunityCalendars", "true");
        }
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, { method: "GET", headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<Calendar[]>(response);
    };

export type CreateCalendarRequest = {
    name: string;
    isPublic: boolean;
    description?: string;
    slug?: string;
    banner?: string;
    placeId?: number;
    communityId?: number;
    /** With communityId, unlink the community's other calendars in the same transaction. */
    replace?: boolean;
};

export const createCalendar = (urlArg: URL, getJwt: () => string) => async (args: CreateCalendarRequest) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const { replace, ...calendar } = args;
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendars`;
    if (replace) {
        url.searchParams.set("replace", "true");
    }
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");
    const body = JSON.stringify(calendar);
    const response = await safeFetch(url, {
        method: "POST",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Calendar>(response);
};

export type EditCalendarRequest = {
    name: string;
    isPublic: boolean;
    description?: string;
    slug?: string;
    banner?: string;
    placeId?: number;
    communityId?: number;
};

export type EditCalendarArgs = {
    id: number;
    calendar: EditCalendarRequest;
};

export const editCalendar = (urlArg: URL, getJwt: () => string) => async (args: EditCalendarArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.id}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");
    const body = JSON.stringify(args.calendar);
    const response = await safeFetch(url, {
        method: "PUT",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Calendar>(response);
};

export type DeleteCalendarArgs = {
    id: number;
};

export const deleteCalendar = (urlArg: URL, getJwt: () => string) => async (args: DeleteCalendarArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.id}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleSafeResponse<string>(response);
};

export type AddEventToCalendarArgs = {
    calendarId: number;
    eventId: number;
};

export const addEventToCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: AddEventToCalendarArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "POST",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export type RemoveEventFromCalendarArgs = {
    calendarId: number;
    eventId: number;
};

export const removeEventFromCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: RemoveEventFromCalendarArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "DELETE",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export type SetOfficialCalendarToEventArgs = {
    calendarId: number;
    eventId: number;
};

export const setOfficialCalendarToEvent =
    (urlArg: URL, getJwt: () => string) => async (args: SetOfficialCalendarToEventArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/official-calendar/${args.calendarId}`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "PUT",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export type UnsetOfficialCalendarFromEventArgs = {
    eventId: number;
};

export const unsetOfficialCalendarFromEvent =
    (urlArg: URL, getJwt: () => string) => async (args: UnsetOfficialCalendarFromEventArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/${args.eventId}/official-calendar`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "DELETE",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

/**
 * Submit an event to a calendar for review
 *
 * This function allows an event owner to submit any event to another user's calendar.
 * The submission requires approval from the calendar owner before the event is officially added.
 *
 * Backend validation:
 * - Event cannot already be assigned to the target calendar
 * - Cannot submit to your own calendar
 * - Creates a notification of type CalendarEventSubmission for the calendar owner
 */
export const submitEventToCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number; eventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}/submit`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "POST",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

/**
 * Approve an event submission to a calendar
 *
 * This function allows a calendar owner to approve a submitted event, officially adding it to their calendar.
 * Only the calendar owner can approve submissions for their calendar.
 *
 * Backend operations:
 * - Confirms submission notification exists with matching payload
 * - Adds event to the calendar via AddEventToCalendar
 * - Sets official calendar for the event via SetOfficialCalendarForEvent
 * - Creates a notification of type CalendarEventSubmissionAccepted for the event owner
 * - Notification includes calendar banner if available
 */
export const approveEventSubmission =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number; eventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}/approve`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "POST",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

/**
 * Decline an event submission to a calendar
 *
 * This function allows a calendar owner to decline a submitted event, rejecting the request to add it to their calendar.
 * Only the calendar owner can decline submissions for their calendar.
 *
 * Backend operations:
 * - Confirms submission notification exists with matching payload
 * - Creates a notification of type CalendarEventSubmissionDeclined for the event owner
 * - Notification includes event banner if available
 * - No changes are made to the calendar or event relationships
 */
export const declineEventSubmission =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number; eventId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/event/${args.eventId}/decline`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "POST",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export const getEventSubmissions =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarId: number }): Promise<CalendarEventSubmission[] | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/submissions`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEventSubmission[]>(response);
    };

export const importEventFromUrl =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { eventUrl: string }): Promise<CalendarEvent | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/events/import-event-from-url`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");
        const body = JSON.stringify({ url: args.eventUrl });
        const response = await safeFetch(url, {
            method: "POST",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarEvent>(response);
    };

export const subscribeToCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendar/${args.calendarId}/subscribe`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "POST",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export const unsubscribeFromCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendar/${args.calendarId}/unsubscribe`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "DELETE",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleStringResponse(response);
    };

export const getUserCalendarSubscriptions =
    (urlArg: URL, getJwt: () => string) => async (): Promise<CalendarDTO[] | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendar-subscriptions`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarDTO[]>(response);
    };

export const isSubscribedToCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendar/${args.calendarId}/is-subscribed`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<{
            isSubscribed: boolean;
        }>(response);
    };

/**
 * Get calendar subscribers
 * Retrieve all subscribers of a calendar. Requires edit permission on the calendar.
 */
export const getCalendarSubscribers =
    (urlArg: URL, getJwt: () => string) =>
    async (args: { calendarId: number }): Promise<AccountDTO[] | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/subscribers`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<AccountDTO[]>(response);
    };

export const GetUserEventsFromCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendar/${args.calendarId}/events`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<{
            events: CalendarEvent[];
            rsvpAcceptedCount: number;
            rsvpWaitlistedCount: number;
            rsvpInvitedCount: number;
            rsvpTentativeCount: number;
            rsvpRequestedCount: number;
            rsvpDeclinedCount: number;
            rsvpRejectedCount: number;
        }>(response);
    };

export const GetUserPaymentsFromCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/calendar/${args.calendarId}/payments`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarPaymentsResponse>(response);
    };

/** A guest's ticket payments across a calendar's events, with their totals. */
export type CalendarPaymentsResponse = {
    payments: CalendarEventTicketOrderPayment[];
    totalAmountBtc: number;
    totalAmountUsd: number;
    /** The paid total in fiatCurrency, in its smallest unit. */
    totalAmountFiat?: number;
    fiatCurrency?: string;
    /** The paid total per fiat currency, in each one's smallest unit (amounts in different currencies can't be added). */
    fiatTotals?: Record<string, number>;
};

export const GetAccountEventsFromCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { npub: string; calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/account/${args.npub}/calendar/${args.calendarId}/events`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<{
            events: CalendarEvent[];
            rsvpAcceptedCount: number;
            rsvpWaitlistedCount: number;
            rsvpInvitedCount: number;
            rsvpTentativeCount: number;
            rsvpRequestedCount: number;
            rsvpDeclinedCount: number;
            rsvpRejectedCount: number;
        }>(response);
    };

export const GetAccountPaymentsFromCalendar =
    (urlArg: URL, getJwt: () => string) => async (args: { npub: string; calendarId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/account/${args.npub}/calendar/${args.calendarId}/payments`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<CalendarPaymentsResponse>(response);
    };

export function markCalendarAsFeatured(urlArg: URL, getJwt: func_GetJwt) {
    return async (args: {
        calendarId: number;
    }) => {
        const jwtToken = getJwt();
        if (!jwtToken) return new Error("JWT token is empty.");

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/mark-featured`;

        const response = await safeFetch(url, {
            method: "PUT",
            headers,
        });

        if (response instanceof Error) return response;
        return handleResponse(response);
    };
}

export function unmarkCalendarAsFeatured(urlArg: URL, getJwt: func_GetJwt) {
    return async (args: {
        calendarId: number;
    }) => {
        const jwtToken = getJwt();
        if (!jwtToken) return new Error("JWT token is empty.");

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar/${args.calendarId}/unmark-featured`;

        const response = await safeFetch(url, {
            method: "PUT",
            headers,
        });

        if (response instanceof Error) return response;
        return handleResponse(response);
    };
}

export function getFeaturedCalendars(urlArg: URL) {
    return async (args: {
        placeId?: number;
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendars/featured`;
        if (args.placeId) {
            url.searchParams.set("placeId", args.placeId.toString());
        }

        const response = await safeFetch(url);

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

/**
 * Public calendars with events whose destination is within about 150 km of
 * `lat`/`lng`, shuffled and capped at 20 server-side. Standalone calendars only
 * unless `includeCommunityCalendars`.
 */
export function getNearbyCalendars(urlArg: URL) {
    return async (args: {
        lat: number;
        lng: number;
        includeCommunityCalendars?: boolean;
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendars/nearby`;
        url.searchParams.set("lat", String(args.lat));
        url.searchParams.set("lng", String(args.lng));
        if (args.includeCommunityCalendars) {
            url.searchParams.set("includeCommunityCalendars", "true");
        }

        const response = await safeFetch(url);

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

export function getRecommendedCalendars(urlArg: URL, getJwt: func_GetJwt) {
    return async (args: {
        placeId?: number;
    }) => {
        const jwtToken = getJwt();
        if (!jwtToken) return new Error("JWT token is empty.");

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendars/recommended`;
        if (args.placeId) {
            url.searchParams.set("placeId", args.placeId.toString());
        }

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

export function getPopularCalendars(urlArg: URL) {
    return async (args: {
        placeId?: number;
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendars/popular`;
        if (args.placeId) {
            url.searchParams.set("placeId", args.placeId.toString());
        }

        const response = await safeFetch(url);

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

export function getNewestCalendars(urlArg: URL) {
    return async (args: {
        placeId?: number;
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendars/newest`;
        if (args.placeId) {
            url.searchParams.set("placeId", args.placeId.toString());
        }

        const response = await safeFetch(url);

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

export function searchCalendars(urlArg: URL) {
    return async (args: {
        search: string;
        placeId?: number;
        page?: number;
        limit?: number;
        /** Also return calendars that belong to a community (standalone only by default). */
        includeCommunityCalendars?: boolean;
    }, options?: {
        signal: AbortSignal;
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendars`;
        url.searchParams.set("search", args.search);
        if (args.placeId) {
            url.searchParams.set("placeId", args.placeId.toString());
        }
        if (args.page) {
            url.searchParams.set("page", args.page.toString());
        }
        if (args.limit) {
            url.searchParams.set("limit", args.limit.toString());
        }
        if (args.includeCommunityCalendars) {
            url.searchParams.set("includeCommunityCalendars", "true");
        }

        const response = await safeFetch(url, {
            signal: options?.signal,
        });

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

export function getCalendarsRandomized(urlArg: URL) {
    return async (args: {
        placeId?: number;
        page?: number;
        limit?: number;
        search?: string;
        calendarEventTags?: CalendarEventTag[];
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendars/randomized`;
        if (args.placeId) {
            url.searchParams.set("placeId", args.placeId.toString());
        }
        if (args.page) {
            url.searchParams.set("page", args.page.toString());
        }
        if (args.limit) {
            url.searchParams.set("limit", args.limit.toString());
        }
        if (args.search) {
            url.searchParams.set("search", args.search);
        }
        if (args.calendarEventTags && args.calendarEventTags.length > 0) {
            // https://github.com/satlantis-dev/api/blob/dev/rest/calendar.go#L1141
            url.searchParams.set("calendarEventTags", args.calendarEventTags.map((tag) => tag.id).join(","));
        }

        const response = await safeFetch(url);

        if (response instanceof Error) return response;
        return handleResponse<CalendarDTO[]>(response);
    };
}

export function getEventsFromCalendar(urlArg: URL, getJwt: func_GetJwt) {
    return async (args: {
        calendarId: number;
        period?: "upcoming" | "past";
        start_date?: string; // 'YYYY-MM-DD' format (overrides period)
        end_date?: string; // 'YYYY-MM-DD' format (overrides period)
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendar/${args.calendarId}/events`;

        if (args.start_date) {
            url.searchParams.set("start_date", args.start_date);
        }
        if (args.end_date) {
            url.searchParams.set("end_date", args.end_date);
        }
        if (args.period) {
            url.searchParams.set("period", args.period);
        }

        // Optional auth: private calendars are only visible to permitted accounts
        const headers = new Headers();
        const jwtToken = getJwt();
        if (jwtToken != "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });

        if (response instanceof Error) return response;
        return handleResponse<CalendarEvent[]>(response);
    };
}

export interface PaginationInfo {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedCalendarEvents {
    events: CalendarEvent[];
    pagination: PaginationInfo;
}

export function getEventsFromCalendarPaginated(urlArg: URL, getJwt: func_GetJwt) {
    return async (args: {
        calendarId: number;
        period?: "upcoming" | "past";
        start_date?: string; // 'YYYY-MM-DD' format (overrides period)
        end_date?: string; // 'YYYY-MM-DD' format (overrides period)
        search?: string; // filters events by title/summary
        page?: number; // default 1
        limit?: number; // default 10
    }) => {
        const url = copyURL(urlArg);
        url.pathname = `/calendar/${args.calendarId}/events/paginated`;

        if (args.start_date) {
            url.searchParams.set("start_date", args.start_date);
        }
        if (args.end_date) {
            url.searchParams.set("end_date", args.end_date);
        }
        if (args.period) {
            url.searchParams.set("period", args.period);
        }
        if (args.search) {
            url.searchParams.set("search", args.search);
        }
        if (args.page) {
            url.searchParams.set("page", args.page.toString());
        }
        if (args.limit) {
            url.searchParams.set("limit", args.limit.toString());
        }

        // Optional auth: private calendars are only visible to permitted accounts
        const headers = new Headers();
        const jwtToken = getJwt();
        if (jwtToken != "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });

        if (response instanceof Error) return response;
        return handleResponse<PaginatedCalendarEvents>(response);
    };
}

// Calendar Event Draft Types
export interface CalendarEventDraft {
    id: number;
    accountId: number;
    title: string;
    draft: any; // Any valid JSON (entire calendar event create data)
    createdAt: string;
    updatedAt: string;
}

// Create Calendar Event Draft
export function createCalendarEventDraft(
    urlArg: URL,
    getJwt: func_GetJwt,
) {
    return async (args: { draft: any }): Promise<CalendarEventDraft | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = "/secure/calendar-event-drafts";

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(args.draft),
        });

        if (response instanceof Error) return response;
        return handleResponse<CalendarEventDraft>(response);
    };
}

// Get User's Calendar Event Drafts
export function getCalendarEventDrafts(
    urlArg: URL,
    getJwt: func_GetJwt,
) {
    return async (): Promise<CalendarEventDraft[] | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = "/secure/calendar-event-drafts";

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, { headers });

        if (response instanceof Error) return response;
        return handleResponse<CalendarEventDraft[]>(response);
    };
}

// Get Single Calendar Event Draft by ID
export function getCalendarEventDraftById(
    urlArg: URL,
    getJwt: func_GetJwt,
) {
    return async (args: { draftId: number }): Promise<CalendarEventDraft | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar-event-drafts/${args.draftId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, { headers });

        if (response instanceof Error) return response;
        return handleResponse<CalendarEventDraft>(response);
    };
}

// Update Calendar Event Draft
export function updateCalendarEventDraft(
    urlArg: URL,
    getJwt: func_GetJwt,
) {
    return async (args: {
        draftId: number;
        draft: any;
    }): Promise<CalendarEventDraft | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar-event-drafts/${args.draftId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");

        const response = await safeFetch(url, {
            method: "PUT",
            headers,
            body: JSON.stringify(args.draft),
        });

        if (response instanceof Error) return response;
        return handleResponse<CalendarEventDraft>(response);
    };
}

// Delete Calendar Event Draft
export function deleteCalendarEventDraft(
    urlArg: URL,
    getJwt: func_GetJwt,
) {
    return async (args: { draftId: number }): Promise<void | Error> => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/calendar-event-drafts/${args.draftId}`;

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "DELETE",
            headers,
        });

        if (response instanceof Error) return response;
        // DELETE typically returns 204 No Content
        if (response.status === 204) return;
        return handleResponse<any>(response);
    };
}

export const inviteContributorToCalendar = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (
    args:
        & {
            calendarId: number;
        }
        & (
            | { contributorId: number; contributorEmail?: never }
            | { contributorEmail: string; contributorId?: never }
        ),
) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.calendarId}/invite-contributor`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const body = JSON.stringify(
        args.contributorEmail !== undefined
            ? { contributorEmail: args.contributorEmail }
            : { contributorId: args.contributorId },
    );

    const response = await safeFetch(url, {
        method: "POST",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

export const removeContributorFromCalendar = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: {
    calendarId: number;
    contributorId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.calendarId}/remove-contributor`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const body = JSON.stringify({
        contributorId: args.contributorId,
    });

    const response = await safeFetch(url, {
        method: "DELETE",
        body,
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

export const acceptInvitationToCalendar = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: {
    calendarId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.calendarId}/accept-invitation`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

export const declineInvitationToCalendar = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: {
    calendarId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.calendarId}/decline-invitation`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

export const getAccountRolesForCalendar = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: {
    calendarId: number;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.calendarId}/account-roles`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<AccountCalendarRole[]>(response);
};
