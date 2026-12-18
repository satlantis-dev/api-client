import { copyURL, handleResponse } from "../../helpers/_helper.ts";
import { safeFetch } from "../../helpers/safe-fetch.ts";
import type { func_GetJwt } from "../../sdk.ts";
import type {
    CalendarEventSurvey,
    CalendarEventSurveyInput,
    CalendarEventSurveyResults,
    CalendarEventSurveySummary,
} from "../../models/survey.ts";

// Event survey routes for event admins (organizer, co-hosts, calendar admins).

const surveyRequest = async <T extends {}>(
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

const surveysPath = (calendarEventId: number) => `/secure/events/${calendarEventId}/surveys`;

/** Lists an event's surveys, newest first, with sent and answered counts. */
export const getEventSurveys = (urlArg: URL, getJwt: func_GetJwt) => (args: { calendarEventId: number }) =>
    surveyRequest<CalendarEventSurveySummary[]>(urlArg, getJwt, "GET", surveysPath(args.calendarEventId));

/** Creates a survey draft. Questions without an id get one. */
export const createEventSurvey =
    (urlArg: URL, getJwt: func_GetJwt) =>
    (args: { calendarEventId: number; survey: CalendarEventSurveyInput }) =>
        surveyRequest<CalendarEventSurvey>(
            urlArg,
            getJwt,
            "POST",
            surveysPath(args.calendarEventId),
            args.survey,
        );

/** Edits a survey draft; a 409 error once it was sent (questions are locked). */
export const updateEventSurvey = (urlArg: URL, getJwt: func_GetJwt) =>
(args: {
    calendarEventId: number;
    surveyId: number;
    survey: CalendarEventSurveyInput;
}) =>
    surveyRequest<CalendarEventSurvey>(
        urlArg,
        getJwt,
        "PUT",
        `${surveysPath(args.calendarEventId)}/${args.surveyId}`,
        args.survey,
    );

/** Deletes a survey with its answers. */
export const deleteEventSurvey =
    (urlArg: URL, getJwt: func_GetJwt) => (args: { calendarEventId: number; surveyId: number }) =>
        surveyRequest<{}>(urlArg, getJwt, "DELETE", `${surveysPath(args.calendarEventId)}/${args.surveyId}`);

/** Emails a preview of the survey email to an address. */
export const sendEventSurveyPreview =
    (urlArg: URL, getJwt: func_GetJwt) =>
    (args: { calendarEventId: number; surveyId: number; email: string }) =>
        surveyRequest<{}>(
            urlArg,
            getJwt,
            "POST",
            `${surveysPath(args.calendarEventId)}/${args.surveyId}/preview`,
            {
                email: args.email,
            },
        );

/**
 * Sends the survey to the picked guests (email and notification) in the background.
 * Guests already sent it are skipped; call again to add guests. Every account must be a guest.
 */
export const sendEventSurvey =
    (urlArg: URL, getJwt: func_GetJwt) =>
    (args: { calendarEventId: number; surveyId: number; accountIds: number[] }) =>
        surveyRequest<{ queued: number }>(
            urlArg,
            getJwt,
            "POST",
            `${surveysPath(args.calendarEventId)}/${args.surveyId}/send`,
            { accountIds: args.accountIds },
        );

/** Closes a survey to answers, or reopens it. */
export const setEventSurveyClosed =
    (urlArg: URL, getJwt: func_GetJwt) =>
    (args: { calendarEventId: number; surveyId: number; closed: boolean }) =>
        surveyRequest<CalendarEventSurvey>(
            urlArg,
            getJwt,
            "PUT",
            `${surveysPath(args.calendarEventId)}/${args.surveyId}/close`,
            { closed: args.closed },
        );

/** The survey with one row per guest it was sent to: email status and answers. */
export const getEventSurveyResults =
    (urlArg: URL, getJwt: func_GetJwt) => (args: { calendarEventId: number; surveyId: number }) =>
        surveyRequest<CalendarEventSurveyResults>(
            urlArg,
            getJwt,
            "GET",
            `${surveysPath(args.calendarEventId)}/${args.surveyId}/results`,
        );
