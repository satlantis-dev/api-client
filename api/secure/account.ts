import { type NostrEvent, NostrKind, prepareNostrEvent } from "@blowater/nostr-sdk";

import {
    ApiError,
    copyURL,
    handleBinaryResponse,
    handleResponse,
    handleSafeResponse,
    handleStringResponse,
} from "../../helpers/_helper.ts";
import { safeFetch } from "../../helpers/safe-fetch.ts";
import type {
    AccountDTO,
    AccountPlaceRole,
    AccountPlaceRoleTypeEnum,
    BlacklistedAccount,
} from "../../models/account.ts";
import type { Activity } from "../../models/activity.ts";
import type { UserTodos } from "../../models/todo.ts";
import type { GoogleWalletData } from "../../models/event.ts";
import type {
    Account,
    AccountSearchDTO,
    AccountSocialLinks,
    func_GetJwt,
    func_GetNostrSigner,
} from "../../sdk.ts";

export const getUserAccount = (urlArg: URL, getJwt: func_GetJwt) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/user/account`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Account>(response);
};

export const saveDeviceInfo = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    deviceId: string;
    token: string;
    platform: string;
    appVersion: string;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/device`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        body: JSON.stringify({
            ...args,
        }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ success: boolean }>(response);
};

export const getFollowedByAccounts = (urlArg: URL, getJwt: func_GetJwt) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/account/${args.npub}/notable-followers`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ totalCount: number; accounts: AccountDTO[] }>(
        response,
    );
};

export const reportContent = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    reportedUserId?: number | null;
    reportedItemId: number;
    type: "profile" | "post" | "event" | "image" | "place" | "comment";
    reason: string;
    link?: string;
    payload?: any;
    location?: string;
    device?: string;
    appVersion?: string;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/createContentReport`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        body: JSON.stringify({
            ...args,
        }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ success: boolean }>(response);
};

export const followTierZeroPlaces = (urlArg: URL, getJwt: func_GetJwt) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/follow-tier-zero-destinations`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ success: boolean }>(response);
};

export const blockAccount = (urlArg: URL, getJwt: func_GetJwt) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/block/${args.npub}`;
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

export const unblockAccount = (urlArg: URL, getJwt: func_GetJwt) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/unblock/${args.npub}`;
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

export const muteAccount = (urlArg: URL, getJwt: func_GetJwt) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/mute/${args.npub}`;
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

export const unmuteAccount = (urlArg: URL, getJwt: func_GetJwt) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/unmute/${args.npub}`;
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

export const checkBlockStatus = (urlArg: URL, getJwt: func_GetJwt) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/block-status/${args.npub}`;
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
        blocked: boolean;
        blocking: boolean;
        muted: boolean;
        muting: boolean;
    }>(response);
};

export type AddAccountRoleArgs = {
    placeId: number;
    type: AccountPlaceRoleTypeEnum;
};

export const addAccountRole = (urlArg: URL, getJwt: func_GetJwt, getSigner: func_GetNostrSigner) =>
async (
    args: AddAccountRoleArgs,
) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const signer = await getSigner();
    if (signer instanceof Error) {
        return signer;
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/destination`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const event = await prepareNostrEvent(signer, {
        kind: 10016 as NostrKind,
        content: "",
    });
    if (event instanceof Error) {
        return event;
    }

    const response = await safeFetch(url, {
        method: "POST",
        body: JSON.stringify({
            ...args,
            event,
        }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<AccountPlaceRole>(response);
};

export const blacklistAccount = (urlArg: URL, getJwt: () => string) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/account/${args.npub}/blacklist`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    const res = await handleSafeResponse<{ status: "success" }>(response);
    if (res instanceof Error) {
        return res;
    }
    if (res.status == "success") {
        return true;
    }
    return new Error("unexpected result", { cause: res });
};

// DELETE /secure/account/{npub}/blacklist — platform admins only. Lifts the blacklist (soft-deleted
// accounts included) and restores the profile from the account's newest kind 0 event; the notes and
// events deleted by the blacklisting stay deleted, and the username isn't restored.
// 404 when the account doesn't exist, 409 when it isn't blacklisted.
export const unblacklistAccount = (urlArg: URL, getJwt: () => string) => async (args: { npub: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/account/${args.npub}/blacklist`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, { method: "DELETE", headers });
    if (response instanceof Error) {
        return response;
    }
    const res = await handleResponse<{ status: "success" }>(response);
    if (res instanceof Error) {
        return res;
    }
    return true;
};

// GET /secure/admin/blacklisted-accounts — platform admins only. Every blacklisted account,
// most recently updated (normally: blacklisted) first.
export const getBlacklistedAccounts = (urlArg: URL, getJwt: () => string) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = "/secure/admin/blacklisted-accounts";
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, { method: "GET", headers });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<BlacklistedAccount[]>(response);
};

export type RemoveAccountRoleArgs = {
    placeId: number;
    type: AccountPlaceRoleTypeEnum;
};

export const removeAccountRole =
    (urlArg: URL, getJwt: () => string, getSigner: func_GetNostrSigner) =>
    async (args: RemoveAccountRoleArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const signer = await getSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/destination`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "DELETE",
            body: JSON.stringify({
                ...args,
                event: await prepareNostrEvent(signer, {
                    kind: 10016 as NostrKind,
                    content: "",
                }),
            }),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<AccountPlaceRole>(response);
    };

export const resendEmailVerification = (urlArg: URL, getJwt: () => string) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/auth/resend-email-verification`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, { headers });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ success: boolean }>(response);
};

export const updateAccountFollowingList =
    (urlArg: URL, getJwt: () => string, getSigner: func_GetNostrSigner) =>
    async (args: { event: NostrEvent<NostrKind.CONTACTS> }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const signer = await getSigner();
        if (signer instanceof Error) {
            return signer;
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/following-list`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        const response = await safeFetch(url, {
            method: "PUT",
            body: JSON.stringify(args.event),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const ok = await handleResponse<string>(response);
        if (ok instanceof Error) return ok;

        return typeof ok == "string" && ok.toLowerCase() == "success";
    };

export const updateAccount = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    npub: string;
    data: {
        event: NostrEvent<NostrKind.META_DATA>;
        about?: string;
        banner?: string;
        name?: string;
        username?: string;
        displayName?: string;
        lud06?: string;
        lud16?: string;
        nip05?: string;
        picture?: string;
        phone?: string;
        website?: string;
        isBusiness?: boolean;
        socialLinks?: AccountSocialLinks;
    };
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/account/${args.npub}`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify(args.data),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Account>(response);
};

export type GetAccountsBySearchArgs = {
    username?: string;
    limit?: number;
    page?: number;
    excludeSelf?: boolean;
    /** Event admins only: people the event's host knows come first (guests, members, calendar subscribers). */
    eventId?: number;
    /** Community admins only: same as eventId, for the community and its owner. */
    communityId?: number;
    /** The caller's own people come first, e.g. for a new event. Ignored with eventId or communityId. */
    asHost?: boolean;
};
export const getAccountsBySearch = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    args: GetAccountsBySearchArgs,
    options?: {
        signal: AbortSignal;
    },
) => {
    const url = copyURL(urlArg);
    // https://linear.app/sat-lantis/issue/SAT-2947/be-support-for-user-search-without-being-signed-in#comment-ae0e0a82
    url.pathname = `/accounts`;
    if (args.username) {
        url.searchParams.set("username", args.username);
    }
    if (args.limit) {
        url.searchParams.set("limit", args.limit.toString());
    }
    if (args.page) {
        url.searchParams.set("page", args.page.toString());
    }
    if (args.excludeSelf) {
        url.searchParams.set("exclude_self", "true");
    }
    if (args.eventId) {
        url.searchParams.set("event_id", args.eventId.toString());
    }
    if (args.communityId) {
        url.searchParams.set("community_id", args.communityId.toString());
    }
    if (args.asHost) {
        url.searchParams.set("as_host", "true");
    }

    // Signed out, the search works too, without the caller's own people first.
    const headers = new Headers();
    const jwtToken = getJwt();
    if (jwtToken !== "") {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, {
        method: "GET",
        headers,
        signal: options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<AccountSearchDTO[]>(response);
};

export const getBlockedAccounts = (urlArg: URL, getJwt: func_GetJwt) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/user/blocked`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Account[]>(response);
};

export const getMutedAccounts = (urlArg: URL, getJwt: func_GetJwt) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/user/muted`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Account[]>(response);
};

export const deleteAccount =
    (urlArg: URL, getJwt: func_GetJwt, getSigner: func_GetNostrSigner) => async () => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const signer = await getSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/account`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const kind0 = await prepareNostrEvent(signer, {
            kind: NostrKind.META_DATA,
            content: "{}",
        });
        if (kind0 instanceof Error) {
            return kind0;
        }

        const body = JSON.stringify({
            event: kind0,
        });

        const response = await safeFetch(url, {
            method: "DELETE",
            body,
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const responseBody = await response.text();
        if (responseBody instanceof Error) {
            return responseBody;
        }
        // the api answers 202 Accepted
        if (response.status >= 200 && response.status < 300) {
            return true;
        }
        return new ApiError(response.status, responseBody);
    };

export type GetUserFollowersArgs = {
    page?: number;
    limit?: number;
};

export function getUserFollowers(urlArg: URL, getJwt: func_GetJwt) {
    return async (args?: GetUserFollowersArgs) => {
        const jwtToken = getJwt();
        if (!jwtToken) return new Error("jwt token is empty");

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/followers`;

        if (args?.limit) url.searchParams.set("limit", args.limit.toString());
        if (args?.page) url.searchParams.set("page", args.page.toString());

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });

        if (response instanceof Error) return response;
        return handleResponse<AccountDTO[]>(response);
    };
}

// SAT-5092: set email on account (e.g. Nostr users) and trigger OTP verification.
export type UpdateEmailArgs = {
    email: string;
    /**
     * Needed to replace a verified email, else the api answers 403: the `token` returned in the last
     * 15 minutes by verifyOTP (code sent to the current email) or by the Apple or Google login.
     */
    proofToken?: string;
};

// Uses PUT /secure/user/account/email with method:"otp" to send an OTP instead of the default link-in-email flow.
// Replacing a verified email needs `proofToken`: see UpdateEmailArgs.
export const setEmailAndSendOTP = (urlArg: URL, getJwt: func_GetJwt) => async (args: UpdateEmailArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/account/email`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");
    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify({ email: args.email, method: "otp", proofToken: args.proofToken }),
        headers,
    });
    if (response instanceof Error) return response;
    return handleResponse<{ status: string; token: string; message: string; is_new_account: boolean }>(
        response,
    );
};

export const updateAccountEmail = (urlArg: URL, getJwt: func_GetJwt) => async (args: UpdateEmailArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/account/email`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");
    const response = await safeFetch(url, {
        method: "PUT",
        body: JSON.stringify(args),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    if (response.status === 202) {
        return { email: args.email, status: "success" as const, httpStatus: 202 };
    }
    return handleResponse<{ email: string; status: "success" | "error" }>(
        response,
    );
};

/**
 * The account's nsec, when the api holds it. Needs a recent proof of identity: `proofToken`, the
 * token `verifyOTP` returns, or a session from a login in the last 15 minutes. Without one the api
 * answers 403.
 */
export const getAccountPrivateKey =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { proofToken?: string } = {}) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/get-private-key`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");
        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify(args),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        const res = await handleResponse<{ key: string }>(response);
        if (res instanceof Error) {
            return res;
        }
        return res.key;
    };

export const getUserActivities =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { page?: number; limit?: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/user/activities`;
        if (args.page) url.searchParams.set("page", args.page.toString());
        if (args.limit) url.searchParams.set("limit", args.limit.toString());

        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, { headers });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<Activity[]>(response);
    };

/** Returns the current user's pending actions (review queues and unanswered invitations), grouped per target. */
export const getUserTodos = (urlArg: URL, getJwt: func_GetJwt) => async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/user/todos`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, { headers });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<UserTodos>(response);
};

export type AdditionalPicturePayload = {
    url: string;
    order: number;
};

export const updateAdditionalPictures =
    (urlArg: URL, getJwt: func_GetJwt) => async (pictures: AdditionalPicturePayload[]) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/account/update/additional-pictures`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "PUT",
            body: JSON.stringify(pictures),
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<{ success: boolean }>(response);
    };

export const canEditCalendar = (urlArg: URL, getJwt: func_GetJwt) => async (args: { calendarId: string }) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/user/permissions/calendar/${args.calendarId}/edit`;
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ canEdit: boolean }>(response);
};

export const getTicketAppleWalletData =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { ticketId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/tickets/${args.ticketId}/wallet/apple`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleBinaryResponse(response);
    };

export const getTicketGoogleWalletData =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { ticketId: number }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }

        const url = copyURL(urlArg);
        url.pathname = `/secure/tickets/${args.ticketId}/wallet/google`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);

        const response = await safeFetch(url, {
            method: "GET",
            headers,
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<GoogleWalletData>(response);
    };
