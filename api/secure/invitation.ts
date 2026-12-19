import { copyURL, handleResponse } from "../../helpers/_helper.ts";
import { safeFetch } from "../../helpers/safe-fetch.ts";
import type { func_GetJwt } from "../../sdk.ts";
import type { EventInvitationDetail, EventInvitationSummary } from "../../models/invitation.ts";

// Sent event invitations (SAT-6231), for event admins (organizer, admin co-hosts).

const invitationRequest = async <T extends {}>(
    urlArg: URL,
    getJwt: func_GetJwt,
    method: string,
    pathname: string,
    body?: unknown,
) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = pathname;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    if (body !== undefined) {
        headers.set("Content-Type", "application/json");
    }
    const response = await safeFetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<T>(response);
};

const invitationsPath = (calendarEventId: number) => `/secure/events/${calendarEventId}/invitations`;

/**
 * Lists the invitations sent for an event, newest first, with who sent each and
 * how far it reached. Invitations sent before SAT-6231 are not listed.
 */
export const getEventInvitations =
    (urlArg: URL, getJwt: func_GetJwt) => (args: { calendarEventId: number }) =>
        invitationRequest<EventInvitationSummary[]>(
            urlArg,
            getJwt,
            "GET",
            invitationsPath(args.calendarEventId),
        );

/** Gets one sent invitation with each recipient's delivery and current RSVP status. */
export const getEventInvitation =
    (urlArg: URL, getJwt: func_GetJwt) => (args: { calendarEventId: number; invitationId: number }) =>
        invitationRequest<EventInvitationDetail>(
            urlArg,
            getJwt,
            "GET",
            `${invitationsPath(args.calendarEventId)}/${args.invitationId}`,
        );

/**
 * Emails a copy of a sent invitation to `email`: its subject, message and tickets
 * as recipients got them, with the event as it is now. Nothing is recorded.
 */
export const sendEventInvitationCopy =
    (urlArg: URL, getJwt: func_GetJwt) =>
    (args: { calendarEventId: number; invitationId: number; email: string }) =>
        invitationRequest<{}>(
            urlArg,
            getJwt,
            "POST",
            `${invitationsPath(args.calendarEventId)}/${args.invitationId}/preview`,
            { email: args.email },
        );
