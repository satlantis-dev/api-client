import { copyURL, handleResponse } from "../helpers/_helper.ts";
import { safeFetch } from "../helpers/safe-fetch.ts";
import type { PublicEventSurvey, SurveyAnswer } from "../models/survey.ts";

// A guest's personal survey link: no sign-in, the token opens one survey.

/** Opens the survey a personal link's token belongs to. 404 for a bad link or a deleted survey. */
export const getPublicEventSurvey = (urlArg: URL) => async (args: { token: string }) => {
    const url = copyURL(urlArg);
    url.pathname = `/surveys/${encodeURIComponent(args.token)}`;
    const response = await safeFetch(url, { method: "GET" });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<PublicEventSurvey>(response);
};

/** Submits the guest's answers; final once saved. 409 when already answered or closed, 400 for invalid answers. */
export const submitPublicEventSurveyResponse =
    (urlArg: URL) => async (args: { token: string; answers: SurveyAnswer[] }) => {
        const url = copyURL(urlArg);
        url.pathname = `/surveys/${encodeURIComponent(args.token)}/response`;
        const headers = new Headers();
        headers.set("Content-Type", "application/json");
        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify({ answers: args.answers }),
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<PublicEventSurvey>(response);
    };

/** Saves one rating before the rest is answered (a score picked in the email), replacing an earlier one.
 * 409 when already answered or closed, 400 for an invalid rating. */
export const savePublicEventSurveyRating =
    (urlArg: URL) => async (args: { token: string; questionId: string; value: number }) => {
        const url = copyURL(urlArg);
        url.pathname = `/surveys/${encodeURIComponent(args.token)}/rating`;
        const headers = new Headers();
        headers.set("Content-Type", "application/json");
        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify({ questionId: args.questionId, value: args.value }),
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<PublicEventSurvey>(response);
    };
