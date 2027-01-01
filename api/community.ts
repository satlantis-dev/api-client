import type { Calendar, CalendarEvent, func_GetJwt } from "@satlantis/api-client";
import type { AccountSearchDTO, SearchAccountDTO } from "../models/account.ts";
import { copyURL, handleResponse, handleStringResponse } from "../helpers/_helper.ts";
import { safeFetch } from "../helpers/safe-fetch.ts";
import type { OfflinePaymentMethod, PaymentMethod, PaymentStatus } from "../models/order.ts";
import type {
    AccountCommunityRole,
    BackgroundTextureSlug,
    Community,
    CommunityCouponPreview,
    CommunityDTO,
    CommunityFAQ,
    CommunityFinancialSummary,
    CommunityFinancialTransactionsResponse,
    CommunityGalleryImage,
    CommunityMember,
    CommunityMembershipPayment,
    CommunityMembershipPeriod,
    CommunityMembershipRefund,
    CommunityMembershipRequest,
    CommunityMembershipRequestStatus,
    CommunityMembershipSubscription,
    CommunityMembershipSubscriptionChange,
    CommunityMembershipSubscriptionDetail,
    CommunityMembershipTier,
    CommunityMemberTimelineEntry,
    CommunityNewsletter,
    CommunityTierExternalStep,
    CommunityUserPermission,
    CommunityWalletInfo,
    CreateMembershipPaymentLinkResponse,
    FontStyleSlug,
    NewsletterAudienceReach,
    NewsletterRecipientDelivery,
    NewsletterSubscription,
    UserCommunity,
    UserCommunityMembershipPaymentsResponse,
} from "../models/community.ts";
import type { GetEventCouponsResponse, OrderCurrency } from "../models/ticketing.ts";
import type { InvitationContact, InvitationFailure } from "../models/invitation.ts";

export type CreateCommunityFromCalendarArgs = {
    calendarId: number;
};
export const createCommunityFromCalendar = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CreateCommunityFromCalendarArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/calendar/${args.calendarId}/community`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Community>(response);
};

export type GetCommunityByIdArgs = {
    communityId: number;
};

export const getCommunityById = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityByIdArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}`;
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
    return handleResponse<Community>(response);
};

export type GetCommunityUserPermissionArgs = {
    communityId: number;
};

export const getCommunityUserPermission = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityUserPermissionArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/permissions/communities/${args.communityId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityUserPermission>(response);
};

export type MemberRecordsPagination = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export type PaginatedMemberRecords<T> = {
    records: T[];
    pagination: MemberRecordsPagination;
};

// The server defaults to page 1, limit 10; omit either param unless the caller sets it.
function setPaginationParams(
    url: URL,
    args: { page?: number; limit?: number },
) {
    if (args.page != null) {
        url.searchParams.set("page", String(args.page));
    }
    if (args.limit != null) {
        url.searchParams.set("limit", String(args.limit));
    }
}

export type ListCommunityMembersArgs = {
    communityId: number;
    order?: "date_desc" | "date_asc" | "num_events" | "revenue" | "start_asc" | "start_desc";
    page?: number;
    limit?: number;
};

export type CommunityMemberExtended = CommunityMember & {
    numEvents: number;
    revenue: number;
};

export type ListCommunityAdminsArgs = {
    communityId: number;
    order?: "date_desc" | "date_asc" | "num_events" | "revenue";
};

export type ListCommunityAdminsResponse = {
    admins: AccountCommunityRole[];
    invited: AccountCommunityRole[];
    declined: AccountCommunityRole[];
};

export type InviteCommunityAdminArgs =
    & { communityId: number }
    & (
        | { inviteeId: number; inviteeEmail?: never; inviteeNpub?: never }
        | { inviteeId?: never; inviteeEmail: string; inviteeNpub?: never }
        | { inviteeId?: never; inviteeEmail?: never; inviteeNpub: string }
    );

export type RespondCommunityAdminInvitationArgs = {
    communityId: number;
};

export const listCommunityMembers = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ListCommunityMembersArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members`;
    setPaginationParams(url, args);
    if (args.order) {
        url.searchParams.set("order", args.order);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<PaginatedMemberRecords<CommunityMemberExtended>>(response);
};

export type ListCommunityMembersAndProspectsArgs = {
    communityId: number;
    order?: "date_desc" | "date_asc" | "num_events" | "revenue" | "start_asc" | "start_desc";
    search?: string;
    page?: number;
    limit?: number;
};

// Returns members and prospects in a single call. Members carry a non-null
// `tierId`; prospects have `tierId == null` (same discriminator the backend
// uses to split the two). Lets the People tab load once and switch tabs
// without refetching.
export const listCommunityMembersAndProspects = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ListCommunityMembersAndProspectsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members-and-prospects`;
    setPaginationParams(url, args);
    if (args.order) {
        url.searchParams.set("order", args.order);
    }
    if (args.search) {
        url.searchParams.set("search", args.search);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<PaginatedMemberRecords<CommunityMemberExtended>>(response);
};

export type DownloadCommunityMembersAndProspectsCsvArgs = {
    communityId: number;
    onlyMembers?: boolean;
    onlyProspects?: boolean;
};

// Returns the same member/prospect population as listCommunityMembersAndProspects, rendered as a
// CSV by the backend. The CSV carries columns the list endpoint never returns (alt_email, phone,
// alt_phone, memo, registration_answers), so it is a download path, not a formatting of data the
// caller already holds.
export const downloadCommunityMembersAndProspectsCsv = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: DownloadCommunityMembersAndProspectsCsvArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members-and-prospects/csv`;
    // Only ever send one of these: the backend rejects the pair with a 400.
    if (args.onlyMembers) {
        url.searchParams.set("onlyMembers", "true");
    } else if (args.onlyProspects) {
        url.searchParams.set("onlyProspects", "true");
    }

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

export type ListCommunityMembersMiniArgs = {
    communityId: number;
    page?: number;
    limit?: number;
};

export type ListCommunityMembersMiniResponse = {
    members: CommunityMember[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

// Member-accessible variant of listCommunityMembers: any authenticated member
// or admin of the community may call it. Returns fewer fields (no
// numEvents/revenue), paginated, sorted by last updated.
export const listCommunityMembersMini = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ListCommunityMembersMiniArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members-mini`;
    if (args.page) {
        url.searchParams.set("page", String(args.page));
    }
    if (args.limit) {
        url.searchParams.set("limit", String(args.limit));
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<ListCommunityMembersMiniResponse>(response);
};

export const listCommunityAdmins = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ListCommunityAdminsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/admins`;
    if (args.order) {
        url.searchParams.set("order", args.order);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<ListCommunityAdminsResponse>(response);
};

export const inviteCommunityAdmin = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: InviteCommunityAdminArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    const { communityId, ...invitee } = args;
    url.pathname = `/secure/communities/${communityId}/admins/invite`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(invitee),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ message: string }>(response);
};

export const acceptCommunityAdminInvitation = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RespondCommunityAdminInvitationArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/admins/accept-invitation`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ message: string }>(response);
};

export const declineCommunityAdminInvitation = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RespondCommunityAdminInvitationArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/admins/decline-invitation`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ message: string }>(response);
};

export type LinkCalendarToCommunityArgs = {
    communityId: number;
    calendarId: number;
    /** Unlink the community's other calendars in the same transaction; a calendar already linked to this community is accepted. */
    replace?: boolean;
};

export const linkCalendarToCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: LinkCalendarToCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/calendars/${args.calendarId}`;
    if (args.replace) {
        url.searchParams.set("replace", "true");
    }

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

export type UnlinkCalendarFromCommunityArgs = {
    communityId: number;
    calendarId: number;
};

export const unlinkCalendarFromCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UnlinkCalendarFromCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/calendars/${args.calendarId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<string>(response);
};

export type MarkCommunityAsFeaturedArgs = {
    communityId: number;
};

// Satlantis-staff only (the backend gates on account.isAdmin, not on community
// admin). Responds 204 with no body, so handleResponse yields {}.
export const markCommunityAsFeatured = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: MarkCommunityAsFeaturedArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/mark-featured`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse(response);
};

export type UnmarkCommunityAsFeaturedArgs = {
    communityId: number;
};

export const unmarkCommunityAsFeatured = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UnmarkCommunityAsFeaturedArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/unmark-featured`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse(response);
};

export type UpdateCommunityListingArgs = {
    communityId: number;
    /** true keeps the community out of public listings (link only); false relists it. */
    isUnlisted: boolean;
};

// Community admins only. PUTs /unlist or /relist; responds 204 with no body,
// so handleResponse yields {}.
export const updateCommunityListing = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityListingArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/${args.isUnlisted ? "unlist" : "relist"}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse(response);
};

export type TransferCommunityOwnershipArgs = {
    communityId: number;
    /** Account of the new owner; must be an active admin of the community. */
    accountId: number;
};

// Owner or platform admin only. The previous owner stays on as an admin, the community
// calendars they own move along, and the linked Stripe account stays linked. Responds 204
// with no body, so handleResponse yields {}.
export const transferCommunityOwnership = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: TransferCommunityOwnershipArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/owner`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({ accountId: args.accountId }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse(response);
};

export type RemoveCommunityAdminsArgs = {
    communityId: number;
    accountIds: number[];
};

export const removeCommunityAdmins = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RemoveCommunityAdminsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/admins`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
        body: JSON.stringify({
            accountIds: args.accountIds,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<string>(response);
};

export type AddMembersToCommunityArgs = {
    communityId: number;
    accountIds: number[];
    // The tier every added account joins; the backend rejects the request without one.
    tierId: number;
    // Paid tiers only (the backend defaults to monthly when omitted); rejected for
    // free ones. To record an off-platform payment, add members one at a time via
    // POST /members/single instead.
    period?: CommunityMembershipPeriod;
};

export const addMembersToCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: AddMembersToCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            accountIds: args.accountIds,
            tierId: args.tierId,
            period: args.period,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    // The members as added, one per account.
    return handleResponse<CommunityMember[]>(response);
};

export type RemoveMembersFromCommunityArgs = {
    communityId: number;
    accountIds: number[];
    // "remove" (default) soft-deletes the record; "prospect" strips the tier
    // but keeps the record; "ban" soft-deletes and sets isBanned = true.
    // Non-managers may only remove themselves: accountIds must contain
    // exactly their own account ID.
    mode?: "remove" | "prospect" | "ban";
};

export const removeMembersFromCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RemoveMembersFromCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
        body: JSON.stringify({
            accountIds: args.accountIds,
            ...(args.mode ? { mode: args.mode } : {}),
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

// A banned row is soft-deleted with its tier stripped, so nothing here says whether the person
// was a member or a prospect before the ban. `bannedAt` is the soft-delete time.
export type BannedCommunityMember = CommunityMember & {
    bannedAt: string;
};

export type ListBannedCommunityMembersArgs = {
    communityId: number;
    search?: string;
    page?: number;
    // Server caps this at 100.
    limit?: number;
};

// Most recently banned first. Requires community management permission.
export const listBannedCommunityMembers = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ListBannedCommunityMembersArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/banned`;
    setPaginationParams(url, args);
    if (args.search) {
        url.searchParams.set("search", args.search);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<PaginatedMemberRecords<BannedCommunityMember>>(response);
};

export type UnbanCommunityMemberArgs = {
    communityId: number;
    // The id from the banned listing; the same row comes back live after the unban.
    memberId: number;
};

// Lifts the ban and restores the person as a prospect (no tier). A 403 can also mean the owner's
// plan limit on prospects would be exceeded — the ApiError text carries the server's reason.
export const unbanCommunityMember = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UnbanCommunityMemberArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/banned/${args.memberId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Record<string, never>>(response);
};

export type CreateCommunityNewsletterArgs = {
    communityId: number;
    subject: string;
    contentHtml: string;
    contentJson?: Record<string, unknown>;
};

export const createCommunityNewsletter = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CreateCommunityNewsletterArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            subject: args.subject,
            contentJson: args.contentJson,
            contentHtml: args.contentHtml,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Community>(response);
};

export type UpdateCommunityNewsletterArgs = {
    communityId: number;
    newsletterId: number;
    subject?: string;
    contentJson?: Record<string, unknown>;
    contentHtml?: string;
    scheduledFor?: string;
};

export const updateCommunityNewsletter = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityNewsletterArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            subject: args.subject,
            contentJson: args.contentJson,
            contentHtml: args.contentHtml,
            scheduledFor: args.scheduledFor,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

export type DeleteCommunityNewsletterArgs = {
    communityId: number;
    newsletterId: number;
};

export const deleteCommunityNewsletter = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: DeleteCommunityNewsletterArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        message: string;
    }>(response);
};

export type GetCommunityNewsletterArgs = {
    communityId: number;
    newsletterId: number;
};

export const getCommunityNewsletter = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityNewsletterArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityNewsletter>(response);
};

export type GetCommunityNewsletterDeliveriesArgs = {
    communityId: number;
    newsletterId: number;
};

// getCommunityNewsletterDeliveries lists the members a newsletter was emailed
// to, with email delivery/open status. Community admins only.
export const getCommunityNewsletterDeliveries = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityNewsletterDeliveriesArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}/deliveries`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<NewsletterRecipientDelivery[]>(response);
};

export type GetCommunityNewsletterAudienceReachArgs = {
    communityId: number;
    newsletterId: number;
};

// getCommunityNewsletterAudienceReach says, for each audience segment, how many
// members were already sent a newsletter. Community admins only.
export const getCommunityNewsletterAudienceReach = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityNewsletterAudienceReachArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}/audience-reach`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<NewsletterAudienceReach>(response);
};

export type SetCommunityNewsletterMemberViewArgs = {
    communityId: number;
    newsletterId: number;
    toMemberView: boolean;
};

// setCommunityNewsletterMemberView lists a published newsletter on the
// community page for members, or hides it there, without sending it again.
// Community admins only.
export const setCommunityNewsletterMemberView = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: SetCommunityNewsletterMemberViewArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}/member-view`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({ toMemberView: args.toMemberView }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityNewsletter>(response);
};

const newsletterSubscriptionRequest =
    (method: "GET" | "POST" | "DELETE") => (urlArg: URL) => async (args: { token: string }) => {
        const url = copyURL(urlArg);
        url.pathname = `/newsletters/unsubscribe/${encodeURIComponent(args.token)}`;
        const response = await safeFetch(url, { method });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<NewsletterSubscription>(response);
    };

// A newsletter email's personal unsubscribe link: no sign-in, the token covers one community's
// newsletters. 404 for a bad link.

/** Returns what an unsubscribe link is for and whether the person still gets the newsletters. */
export const getNewsletterSubscription = newsletterSubscriptionRequest("GET");

/** Opts the person out of the community's newsletters. 403 for an admin of the community. */
export const unsubscribeFromNewsletter = newsletterSubscriptionRequest("POST");

/** Undoes unsubscribeFromNewsletter. */
export const resubscribeToNewsletter = newsletterSubscriptionRequest("DELETE");

export type SetNewsletterSubscriptionArgs = {
    communityId: number;
    subscribed: boolean;
};

// setNewsletterSubscription turns a community's newsletters on or off for the
// signed-in member. 400 without a verified email, 403 when an admin of the
// community turns them off.
export const setNewsletterSubscription =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: SetNewsletterSubscriptionArgs) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/communities/${args.communityId}/newsletters/subscription`;
        const headers = new Headers();
        headers.set("Authorization", `Bearer ${jwtToken}`);
        headers.set("Content-Type", "application/json");
        const response = await safeFetch(url, {
            method: "PUT",
            headers,
            body: JSON.stringify({ subscribed: args.subscribed }),
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<NewsletterSubscription>(response);
    };

export type GetCommunityNewslettersArgs = {
    communityId: number;
};

export const getCommunityNewsletters = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityNewslettersArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityNewsletter[]>(response);
};

export type PreviewCommunityNewsletterArgs = {
    communityId: number;
    newsletterId: number;
    email: string;
};

export const previewCommunityNewsletter = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: PreviewCommunityNewsletterArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}/preview`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            email: args.email,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<string>(response);
};

export type SendCommunityNewsletterArgs = {
    communityId: number;
    newsletterId: number;
    /**
     * Membership tier IDs to send to; 0 selects prospects (members with no
     * tier). Omitted entirely means "all members with an assigned tier,
     * excluding prospects" — the server-side default. An empty array is
     * rejected by the server with 400.
     */
    audience?: number[];
    /**
     * Additionally send to the community's active admins, deduplicated against
     * the member audience. Purely additive — there is no encoding for "admins
     * only", since an absent `audience` still means every tiered member.
     */
    includeAdmins?: boolean;
    /**
     * List the newsletter on the community page for members of the tiers it was
     * sent to. Omitted keeps the current setting (shown for a new newsletter).
     */
    toMemberView?: boolean;
};

export const sendCommunityNewsletter = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: SendCommunityNewsletterArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/${args.newsletterId}/send`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    // Only attach a body when a field is supplied: existing callers send none at
    // all and the server reads that as "every tiered member, no admins". Each
    // field is omitted independently so neither implies the other.
    let body: string | undefined;
    if (
        args.audience !== undefined || args.includeAdmins !== undefined ||
        args.toMemberView !== undefined
    ) {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify({
            ...(args.audience !== undefined ? { audience: args.audience } : {}),
            ...(args.includeAdmins !== undefined ? { includeAdmins: args.includeAdmins } : {}),
            ...(args.toMemberView !== undefined ? { toMemberView: args.toMemberView } : {}),
        });
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{
        status: string;
    }>(response);
};

export type GetCommunityNewsletterAudienceSizeArgs = {
    communityId: number;
    /**
     * Membership tier IDs to count; 0 selects prospects. Serialized as a
     * repeated `tierId` query param. Omitted or empty means "all members with
     * an assigned tier, excluding prospects" — matching the send default.
     */
    tierIds?: number[];
    /**
     * Additionally count the community's active admins, deduplicated against the
     * member audience. Mirrors the send field, so the count matches what is sent.
     */
    includeAdmins?: boolean;
    /**
     * Only count the members this newsletter has not been sent to yet: who
     * sending it again reaches.
     */
    newsletterId?: number;
};

export const getCommunityNewsletterAudienceSize = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityNewsletterAudienceSizeArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/newsletters/audience-size`;
    for (const tierId of args.tierIds ?? []) {
        url.searchParams.append("tierId", String(tierId));
    }
    // The server compares the raw string to "true", so a false flag is
    // indistinguishable from an absent one — left off the URL rather than "false".
    if (args.includeAdmins) {
        url.searchParams.set("includeAdmins", "true");
    }
    if (args.newsletterId) {
        url.searchParams.set("newsletterId", String(args.newsletterId));
    }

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
        audienceSize: number;
    }>(response);
};

export type GetCommunityCalendarEventsArgs = {
    communityId: number;
    period?: "past" | "upcoming" | "all";
};

export const getCommunityCalendarEvents = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityCalendarEventsArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}/calendars/events`;
    if (args.period) {
        url.searchParams.set("period", args.period);
    }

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
    return handleResponse<Calendar[]>(response);
};

export type GetPublicCommunityAdminsArgs = {
    communityId: number;
};

export const getPublicCommunityAdmins = (urlArg: URL) => async (args: GetPublicCommunityAdminsArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}/admins`;
    const response = await safeFetch(url, { method: "GET" });
    if (response instanceof Error) return response;
    return handleResponse<SearchAccountDTO[]>(response);
};

export type GetCommunityEventsArgs = {
    communityId: number;
    period?: "past" | "upcoming" | "all";
};

export const getCommunityEvents = (
    urlArg: URL,
) =>
async (args: GetCommunityEventsArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}/events`;
    if (args.period) {
        url.searchParams.set("period", args.period);
    }

    const response = await safeFetch(url, {
        method: "GET",
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CalendarEvent[]>(response);
};

export type CreateCommunityArgs = {
    name: string;
    bio?: string;
    blurb?: string;
    description?: string;
    banner?: string;
    notice?: string;
    termsAndConditions?: string;
    faq?: CommunityFAQ[];
    socialLinks?: Record<string, unknown>;
    chatLinks?: Record<string, unknown>;
    themeId?: number;
    fontStyle?: FontStyleSlug | ""; // "" clears it back to the default
    backgroundTexture?: BackgroundTextureSlug | ""; // "" clears it
    logo?: string;
    whopId?: string;
    paymentMethods?: PaymentMethod[];
};

export type GetCommunitiesArgs = {
    whopId?: string;
};

export const getCommunities = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunitiesArgs): Promise<Community[] | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/communities`;
    if (args.whopId) url.searchParams.set("whopId", args.whopId);

    const headers = new Headers();
    const jwtToken = getJwt();
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, { method: "GET", headers });
    if (response instanceof Error) return response;

    const result = await handleResponse<Community[] | Community>(response);
    if (result instanceof Error) return result;

    return Array.isArray(result) ? result : [result];
};

export const createCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CreateCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(args),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Community>(response);
};

export type UpdateCommunityArgs = {
    communityId: number;
    name?: string;
    bio?: string;
    blurb?: string;
    description?: string;
    banner?: string;
    notice?: string;
    termsAndConditions?: string; // "" clears them
    faq?: CommunityFAQ[];
    socialLinks?: Record<string, string>;
    chatLinks?: Record<string, string>;
    themeId?: number; // 0 clears it, back to the default look
    fontStyle?: FontStyleSlug | ""; // "" clears it back to the default
    backgroundTexture?: BackgroundTextureSlug | ""; // "" clears it
    logo?: string;
    whopId?: string;
    paymentMethods?: PaymentMethod[];
    // Default registration for every tier without its own; `{ questions: [] }` clears the questions.
    registrationQuestions?: Record<string, unknown>;
    externalStep?: CommunityTierExternalStep; // empty title, instructions and url remove it
};

export const updateCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const { communityId, ...body } = args;
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${communityId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Community>(response);
};

export type ChangeCommunityCurrencyArgs = {
    communityId: number;
    currency: OrderCurrency;
};

// Changes a community's currency. The backend converts all paid tier amounts from the
// old currency to the new one at the current exchange rate. Rejected with 403 once a
// paid membership transaction exists for the community (currency is then locked).
// Returns an empty object on success (204).
export const changeCommunityCurrency = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ChangeCommunityCurrencyArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/currency`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({ currency: args.currency }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Record<string, never>>(response);
};

export type MembershipTierPayload = {
    name: string;
    description?: string;
    blurb?: string;
    buttonText?: string;
    memberGreeting?: string; // empty string clears it (falls back to the community greeting)
    chatLinks?: Record<string, string>; // replaces the whole map; an empty map clears it (falls back to the community chat links)
    externalStep?: CommunityTierExternalStep; // empty title, instructions and url remove it
    // Together with externalStep, overrides the community's registration defaults. An empty
    // `{ questions: [] }` with a blank externalStep removes the override.
    registrationQuestions?: Record<string, unknown>;
    isGated?: boolean;
    isPaid?: boolean;
    isRecommended?: boolean;
    currency?: OrderCurrency;
    monthlyAmount?: number;
    quarterlyAmount?: number;
    yearlyAmount?: number;
    rank?: number;
};

export type CreateCommunityMembershipTierArgs = MembershipTierPayload & {
    communityId: number;
};

export const createCommunityMembershipTier = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CreateCommunityMembershipTierArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/tiers`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const { communityId: _communityId, ...payload } = args;

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipTier>(response);
};

export type UpdateCommunityMembershipTierArgs = Partial<MembershipTierPayload> & {
    communityId: number;
    tierId: number;
};

export const updateCommunityMembershipTier = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityMembershipTierArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/tiers/${args.tierId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const { communityId: _communityId, tierId: _tierId, ...payload } = args;

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipTier>(response);
};

export type DeleteCommunityMembershipTierArgs = {
    communityId: number;
    tierId: number;
};

export const deleteCommunityMembershipTier = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: DeleteCommunityMembershipTierArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/tiers/${args.tierId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ message: string }>(response);
};

/////////////////////////// Membership Requests ///////////////////////////

export type SubmitCommunityMembershipRequestArgs = {
    communityId: number;
    tierId: number;
    registrationAnswers?: Record<string, unknown>;
    // Required when the requested tier is paid.
    period?: CommunityMembershipPeriod;
    paymentMethod?: PaymentMethod;
    // Accepts the community's terms and conditions; required when the community has them
    // and the account isn't on a tier yet.
    acceptTerms?: boolean;
    // Confirms the tier's external step; required when the requested tier has one.
    confirmExternalStep?: boolean;
    // Coupon to apply to a paid tier's first charge; preview it with previewCommunityCoupon.
    couponCode?: string;
};

export type MembershipCardSetup = {
    subscriptionId: number;
    clientSecret: string;
    setupIntentId: string;
    stripeCustomerId: string;
    stripeConnectAccountId: string;
    stripePublishableKey: string;
};

export type SubmitCommunityMembershipRequestResponse = {
    request: CommunityMembershipRequest;
    subscription?: CommunityMembershipSubscription;
    subscriptionChange?: CommunityMembershipSubscriptionChange;
    cardSetup?: MembershipCardSetup;
};

export const submitCommunityMembershipRequest = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: SubmitCommunityMembershipRequestArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/requests`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            tierId: args.tierId,
            registrationAnswers: args.registrationAnswers,
            period: args.period,
            paymentMethod: args.paymentMethod,
            acceptTerms: args.acceptTerms,
            confirmExternalStep: args.confirmExternalStep,
            couponCode: args.couponCode,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<SubmitCommunityMembershipRequestResponse>(response);
};

export type GetCommunityMembershipRequestsArgs = {
    communityId: number;
    status?: CommunityMembershipRequestStatus;
};

export const getCommunityMembershipRequests = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityMembershipRequestsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/requests`;
    if (args.status) {
        url.searchParams.set("status", args.status);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipRequest[]>(response);
};

type ReviewCommunityMembershipRequestArgs = {
    communityId: number;
    requestId: number;
    notes?: string;
};

export type AcceptCommunityMembershipRequestArgs = ReviewCommunityMembershipRequestArgs;
export type RejectCommunityMembershipRequestArgs = ReviewCommunityMembershipRequestArgs;
export type CancelCommunityMembershipRequestArgs = ReviewCommunityMembershipRequestArgs;

const reviewCommunityMembershipRequest = (
    urlArg: URL,
    getJwt: func_GetJwt,
    method: "PUT" | "DELETE",
    action: "accept" | "reject" | "cancel",
) =>
async (args: ReviewCommunityMembershipRequestArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = action === "cancel"
        ? `/secure/communities/${args.communityId}/requests/${args.requestId}`
        : `/secure/communities/${args.communityId}/requests/${args.requestId}/${action}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method,
        headers,
        body: JSON.stringify({ notes: args.notes }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipRequest>(response);
};

export const acceptCommunityMembershipRequest = (
    urlArg: URL,
    getJwt: func_GetJwt,
): (args: AcceptCommunityMembershipRequestArgs) => Promise<CommunityMembershipRequest | Error> =>
    reviewCommunityMembershipRequest(urlArg, getJwt, "PUT", "accept");

export const rejectCommunityMembershipRequest = (
    urlArg: URL,
    getJwt: func_GetJwt,
): (args: RejectCommunityMembershipRequestArgs) => Promise<CommunityMembershipRequest | Error> =>
    reviewCommunityMembershipRequest(urlArg, getJwt, "PUT", "reject");

export const cancelCommunityMembershipRequest = (
    urlArg: URL,
    getJwt: func_GetJwt,
): (args: CancelCommunityMembershipRequestArgs) => Promise<CommunityMembershipRequest | Error> =>
    reviewCommunityMembershipRequest(urlArg, getJwt, "DELETE", "cancel");

/////////////////////////// Membership Subscriptions ///////////////////////////

// No `period` here on purpose: the handler decodes only cancelAtPeriodEnd and
// paymentMethod, so a period sent here is silently dropped rather than rejected.
// The backend's own docs point elsewhere ("To change the billing period, submit a
// period_change membership request instead") — but note that route does not work
// either: submitCommunityMembershipRequest is rejected with "Already a member of
// this tier" before it can classify a request against the member's own tier as a
// period_change, which is the only shape that qualifies. There is currently NO way
// to change billing frequency from any client; tracked in SAT-5800.
export type ModifyActiveMembershipSubscriptionArgs = {
    communityId: number;
    subscriptionId: number;
    cancelAtPeriodEnd?: boolean;
    paymentMethod?: PaymentMethod;
};

export const modifyActiveMembershipSubscription = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ModifyActiveMembershipSubscriptionArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            cancelAtPeriodEnd: args.cancelAtPeriodEnd,
            paymentMethod: args.paymentMethod,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipSubscription>(response);
};

export type RenewPastDueMembershipSubscriptionArgs = {
    communityId: number;
    subscriptionId: number;
    // Records a payment the admin already collected off-platform for this
    // renewal, created already `paid`. Also cancels any open offline payment
    // on the subscription (e.g. one the member submitted).
    offlinePaymentInfo?: OfflinePaymentInfo;
};

/**
 * Admin-only: renews a past_due subscription by one period from where its last period ended.
 * The backend rejects any other status. Without `offlinePaymentInfo` no payment is recorded.
 */
export const renewPastDueMembershipSubscription = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RenewPastDueMembershipSubscriptionArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/renew`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    let body: string | undefined;
    if (args.offlinePaymentInfo) {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify({
            offlinePaymentInfo: toOfflinePaymentInfoBody(args.offlinePaymentInfo),
        });
    }

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipSubscription>(response);
};

export type CreateMembershipPaymentLinkArgs = {
    communityId: number;
    accountId: number;
    tierId: number;
    period: CommunityMembershipPeriod;
    couponCode?: string;
};

/**
 * Admin-only: creates a pending_payment subscription for a prospect and returns a pay link for it.
 * The backend emails the link and sends an in-app notification; the link auto-cancels after 72h.
 * Error bodies are plain text (e.g. 409 "account is already a member of this community").
 */
export const createMembershipPaymentLink = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CreateMembershipPaymentLinkArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/payment-links`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            accountId: args.accountId,
            tierId: args.tierId,
            period: args.period,
            couponCode: args.couponCode,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CreateMembershipPaymentLinkResponse>(response);
};

// GET /secure/communities/{id}/coupons — community admins; the community's coupons bucketed into
// active, inactive (switched off, not started or ended) and deleted. Create, update and delete
// go through the shared /secure/coupons calls (createEventCoupon etc.) with scope "community".
export const getCommunityCoupons = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    communityId: number,
): Promise<GetEventCouponsResponse | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${communityId}/coupons`;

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

export type PreviewCommunityCouponArgs = {
    communityId: number;
    couponCode: string;
    tierId: number;
    period: CommunityMembershipPeriod;
    // Whose single-use check to run. Ignored by the backend when a JWT is sent, so this method
    // never sends one: an admin previewing for a prospect must be checked as the prospect.
    email?: string;
};

// POST /communities/{id}/coupon/preview — public; validates a coupon against a tier and period.
export const previewCommunityCoupon = (urlArg: URL) => async (args: PreviewCommunityCouponArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}/coupon/preview`;

    const headers = new Headers();
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            couponCode: args.couponCode,
            tierId: args.tierId,
            period: args.period,
            email: args.email,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityCouponPreview>(response);
};

export type CancelMembershipPaymentLinkArgs = {
    communityId: number;
    subscriptionId: number;
};

export const cancelMembershipPaymentLink = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CancelMembershipPaymentLinkArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<Record<string, never>>(response);
};

export type StartMembershipCardSetupArgs = {
    communityId: number;
    subscriptionId: number;
};

export const startMembershipSubscriptionCardSetup = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: StartMembershipCardSetupArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/setup-intent`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<MembershipCardSetup>(response);
};

export type MembershipLightningInvoice = {
    subscriptionId: number;
    paymentRequest: string;
    paymentHash: string;
    amountSats: number;
};

export type StartMembershipLightningInvoiceArgs = {
    communityId: number;
    subscriptionId: number;
    // Refund destination recorded on the resulting payment. Optional: when it is
    // omitted the backend falls back to the member's Satlantis wallet address,
    // so this is only ever set when the member named an external one. Callers
    // trim and omit empty values rather than sending a blank string.
    lightningAddress?: string;
};

export const startMembershipSubscriptionLightningInvoice = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: StartMembershipLightningInvoiceArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/lightning-invoice`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        // An absent lightningAddress drops the key, sending `{}` — which the
        // backend's optional-body decoder treats exactly like no body at all.
        body: JSON.stringify({ lightningAddress: args.lightningAddress }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<MembershipLightningInvoice>(response);
};

export type MembershipOnchainPayment = {
    subscriptionId: number;
    address: string;
    // BIP21 URI for the amount still owed (`remainingSats`), not the full price.
    paymentUri: string;
    amountSats: number;
    receivedSats: number;
    remainingSats: number;
    // ISO timestamp. The address is valid for 45 minutes from mint.
    expiresAt: string;
};

export type StartMembershipOnchainPaymentArgs = {
    communityId: number;
    subscriptionId: number;
    // Refund destination for a partial or late payment. Optional: when omitted
    // the backend falls back to the member's Satlantis wallet address.
    lightningAddress?: string;
};

// Mints (or re-reads) the on-chain address for a pending membership subscription.
// Re-calling while the address is still valid returns the same address with fresh
// received/remaining totals. Re-calling after expiry expires the old address (any
// partial payment becomes refund-due) and mints a new one for the full amount.
export const startMembershipSubscriptionOnchainPayment = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: StartMembershipOnchainPaymentArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/onchain-address`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ lightningAddress: args.lightningAddress }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<MembershipOnchainPayment>(response);
};

export type StartMembershipOfflinePaymentArgs = {
    communityId: number;
    subscriptionId: number;
};

// Returns the open offline payment for a subscription awaiting payment
// (pending_payment, or past_due for a renewal), creating a pending one if there
// is none. Re-calling returns the same payment, PENDING or SUBMITTED, until it is
// confirmed or cancelled. Subscription owner only; the backend rejects
// pending_approval, so a gated tier must be approved first.
export const startMembershipSubscriptionOfflinePayment = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: StartMembershipOfflinePaymentArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/offline-payment`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipPayment>(response);
};

export type SubmitOfflineMembershipPaymentArgs = {
    communityId: number;
    subscriptionId: number;
    paymentId: number;
    // Smallest currency unit (cents / sats), > 0.
    amount: number;
    // Send the payment's own currency: the backend defaults to the community's,
    // which differs for a BTC community (its offline subscriptions are in USD).
    currency: OrderCurrency;
    // Defaults to OfflinePaymentMethod.OTHER.
    method?: OfflinePaymentMethod;
    // A URL from uploadFile; the backend takes no file itself.
    proofImageUrl?: string;
    // Max 500 characters.
    notes?: string;
    // YYYY-MM-DD, not in the future.
    paymentDate?: string;
};

// Records what the member paid off-platform and moves the payment from PENDING
// to SUBMITTED, where it stays until an admin confirms it. One shot: the backend
// rejects a payment that is no longer PENDING, and there is no way to edit or
// resubmit it.
export const submitOfflineMembershipPayment = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: SubmitOfflineMembershipPaymentArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/payments/${args.paymentId}/submit-offline`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    // The response names these proofImageUrl and submitNotes.
    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            offlinePaymentAmount: args.amount,
            offlinePaymentCurrency: args.currency,
            offlinePaymentMethod: args.method,
            offlinePaymentProofImageUrl: args.proofImageUrl,
            offlinePaymentNotes: args.notes,
            offlinePaymentDate: args.paymentDate,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipPayment>(response);
};

export type ConfirmOfflineMembershipPaymentArgs = {
    communityId: number;
    subscriptionId: number;
    paymentId: number;
    // Max 500 characters.
    reviewNotes?: string;
    // The payment's submittedAt as the admin reviewed it. If the member resubmitted
    // since, the backend refuses with 409 rather than confirm unseen details.
    submittedAt?: string;
};

// Admin-only: marks a SUBMITTED offline payment paid, which activates or renews
// the membership. See rejectOfflineMembershipPayment for the counterpart.
export const confirmOfflineMembershipPayment = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ConfirmOfflineMembershipPaymentArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/payments/${args.paymentId}/confirm-offline`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            reviewNotes: args.reviewNotes,
            submittedAt: args.submittedAt,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipPayment>(response);
};

export type RejectOfflineMembershipPaymentArgs = {
    communityId: number;
    subscriptionId: number;
    paymentId: number;
    // Required, max 500 characters. Shown to the member.
    reason: string;
    // As for confirm: a resubmission since this submittedAt gets a 409.
    submittedAt?: string;
};

// Admin-only: turns down a SUBMITTED offline payment. It goes back to PENDING with
// the reason in reviewNotes, so the member can correct it and submit it again; the
// rejected details move to metadata.offlineRejections.
export const rejectOfflineMembershipPayment = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RejectOfflineMembershipPaymentArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/payments/${args.paymentId}/reject-offline`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            reason: args.reason,
            submittedAt: args.submittedAt,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipPayment>(response);
};

export type GetMembershipSubscriptionPaymentsArgs = {
    communityId: number;
    subscriptionId: number;
    status?: PaymentStatus;
};

export const getMembershipSubscriptionPayments = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetMembershipSubscriptionPaymentsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/payments`;
    if (args.status) {
        url.searchParams.set("status", args.status);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipPayment[]>(response);
};

export type CreateMembershipSubscriptionRefundArgs = {
    communityId: number;
    subscriptionId: number;
    paymentId: number;
    amount: number;
    reason?: string;
    // Provided → refund pays this address; omitted/null → credited to the
    // member's Satlantis wallet.
    lightningAddress?: string | null;
};

// Issues a lightning refund against a paid membership payment. Lightning
// payments only — the backend rejects refunds on Stripe payments. Caller must
// be a community admin. Returns the created (initially pending) refund.
export const createMembershipSubscriptionRefund = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: CreateMembershipSubscriptionRefundArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/payments/${args.paymentId}/refunds`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            amount: args.amount,
            reason: args.reason,
            lightningAddress: args.lightningAddress,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipRefund>(response);
};

export type MembershipRefundFeeEstimationArgs = {
    communityId: number;
    subscriptionId: number;
    paymentId: number;
    amount: number;
    lightningAddress?: string;
};

export type MembershipRefundFeeEstimationResponse = {
    fee: number;
    maxRefundableAmount: number;
};

// Estimated lightning network fee for a refund of `amount` sats, optionally to a
// specific destination address. Same shape as the events refund estimation.
export const getMembershipSubscriptionRefundFeeEstimation = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: MembershipRefundFeeEstimationArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname =
        `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}/payments/${args.paymentId}/refunds/fee-estimation`;
    url.searchParams.set("amount", String(args.amount));
    if (args.lightningAddress) {
        url.searchParams.set("lightning_address", args.lightningAddress);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<MembershipRefundFeeEstimationResponse>(response);
};

export type GetUserCommunityMembershipPaymentsArgs = {
    communityId: number;
    page?: number;
    limit?: number;
    status?: PaymentStatus[];
};

// Payments made by the caller across ALL of their membership subscriptions
// for the community (the subscription-scoped endpoint resets on plan change).
export const getUserCommunityMembershipPayments = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetUserCommunityMembershipPaymentsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/communities/${args.communityId}/payments`;
    if (args.page) {
        url.searchParams.set("page", String(args.page));
    }
    if (args.limit) {
        url.searchParams.set("limit", String(args.limit));
    }
    for (const status of args.status ?? []) {
        // The handler reads repeated ?status= params; it does NOT split commas.
        url.searchParams.append("status", status);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<UserCommunityMembershipPaymentsResponse>(response);
};

export type GetMembershipSubscriptionArgs = {
    communityId: number;
    subscriptionId: number;
};

export const getMembershipSubscription = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetMembershipSubscriptionArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/subscriptions/${args.subscriptionId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipSubscriptionDetail>(response);
};

export type GetCommunityFinancialTransactionsArgs = {
    communityId: number;
    page?: number;
    limit?: number;
    status?: PaymentStatus[];
};

export const getCommunityFinancialTransactions = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityFinancialTransactionsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/financials/transactions`;
    if (args.page) {
        url.searchParams.set("page", String(args.page));
    }
    if (args.limit) {
        url.searchParams.set("limit", String(args.limit));
    }
    if (args.status && args.status.length > 0) {
        url.searchParams.set("status", args.status.join(","));
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityFinancialTransactionsResponse>(response);
};

export type GetCommunityMemberTransactionsArgs = {
    communityId: number;
    memberId: number;
    page?: number;
    limit?: number;
    status?: PaymentStatus[];
};

// Membership payment history (payments and refunds, newest first) for a single
// member across all their subscriptions. Caller must be a community admin or
// the member themselves. Same item shape as the financial transactions list,
// including the denormalized tierName/accountName.
export const getCommunityMemberTransactions = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityMemberTransactionsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members/${args.memberId}/transactions`;
    if (args.page) {
        url.searchParams.set("page", String(args.page));
    }
    if (args.limit) {
        url.searchParams.set("limit", String(args.limit));
    }
    for (const status of args.status ?? []) {
        url.searchParams.append("status", status);
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityFinancialTransactionsResponse>(response);
};

export type GetCommunityWalletArgs = {
    communityId: number;
};

// The community's lightning wallet, creating one if it doesn't exist yet.
// Owner-gated: a community admin who is not the owner gets a 403, so callers
// that only need the balance as a convenience should tolerate failure rather
// than block on it.
export const getCommunityWallet = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityWalletArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/wallet`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityWalletInfo>(response);
};

export type GetCommunityFinancialSummaryArgs = {
    communityId: number;
};

// Financial summary (MRR, earnings, per-tier and per-month stats). Monetary
// values are in the community's master currency's smallest unit.
export const getCommunityFinancialSummary = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityFinancialSummaryArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/financials/summary`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityFinancialSummary>(response);
};

/////////////////////////// User-scoped reads ///////////////////////////

export type GetUserCommunityMembershipRequestsArgs = {
    communityId: number;
};

export const getUserCommunityMembershipRequests = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetUserCommunityMembershipRequestsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/communities/${args.communityId}/requests`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMembershipRequest[]>(response);
};

export const getUserCommunityMemberships = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/communities/members`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMember[]>(response);
};

/////////////////////////// Community CRUD (delete) ///////////////////////////

export type DeleteCommunityArgs = {
    communityId: number;
    /** Also delete the community's calendars; by default they are kept and detached. */
    deleteCalendars?: boolean;
};

export const deleteCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: DeleteCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}`;
    if (args.deleteCalendars) {
        url.searchParams.set("deleteCalendars", "true");
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<string>(response);
};

/////////////////////////// Community discovery ///////////////////////////

/**
 * Communities flagged as featured. Public, capped at 20 server-side, and
 * shuffled on every request — the order is not stable across calls.
 */
export type GetCommunityCarouselArgs = {
    /** Only communities with at least one calendar in this place. */
    placeId?: number;
};

export const getFeaturedCommunities = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityCarouselArgs = {}) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/featured`;
    if (args.placeId != undefined) {
        url.searchParams.set("placeId", String(args.placeId));
    }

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
    return handleResponse<CommunityDTO[]>(response);
};

/**
 * Communities with a calendar in a destination within about 150 km of
 * `lat`/`lng`. Public, shuffled and capped at 20 server-side.
 */
export const getNearbyCommunities = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: { lat: number; lng: number }) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/nearby`;
    url.searchParams.set("lat", String(args.lat));
    url.searchParams.set("lng", String(args.lng));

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
    return handleResponse<CommunityDTO[]>(response);
};

/**
 * The most recently created communities. Public, ordered `createdAt` descending
 * and capped at 20 server-side. Communities with no members are included.
 */
export const getNewestCommunities = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityCarouselArgs = {}) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/newest`;
    if (args.placeId != undefined) {
        url.searchParams.set("placeId", String(args.placeId));
    }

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
    return handleResponse<CommunityDTO[]>(response);
};

/**
 * Every community the authenticated account owns, is an accepted admin of, or
 * holds a membership tier in — each annotated with its highest role. The server
 * deduplicates and sorts by role (owner, admin, member) then newest first, so
 * the response order is the render order.
 */
export type GetUserCommunitiesResponse = {
    communities: UserCommunity[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
};

export const getUserCommunities = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async () => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/communities`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GetUserCommunitiesResponse>(response);
};

export type GetAccountCommunitiesArgs = {
    npub: string;
};

/**
 * Same envelope and same role annotation as {@link GetUserCommunitiesResponse},
 * for an arbitrary account rather than the caller. The route is public and is not
 * narrowed for other accounts: it includes the account's tiered memberships, not
 * just what it owns or admins.
 */
export type GetAccountCommunitiesResponse = GetUserCommunitiesResponse;

export const getAccountCommunities = (urlArg: URL) => async (args: GetAccountCommunitiesArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/account/${args.npub}/communities`;

    const response = await safeFetch(url, {
        method: "GET",
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<GetAccountCommunitiesResponse>(response);
};

export type SearchCommunitiesArgs = {
    /** Fuzzy term. The backend 400s below 3 characters. */
    search?: string;
    /** Exact Whop ID. The backend 400s below 15 characters. */
    whopId?: string;
    /** Only communities with at least one calendar in this place. */
    placeId?: number;
    page?: number;
    /** Defaults to 10 server-side. */
    limit?: number;
};

/** Returned unconditionally, including for unpaged `whopId` lookups. */
export type SearchCommunitiesResponse = {
    communities: CommunityDTO[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
};

export const searchCommunities = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: SearchCommunitiesArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities`;
    if (args.search) {
        url.searchParams.set("search", args.search);
    }
    if (args.whopId) {
        url.searchParams.set("whopId", args.whopId);
    }
    if (args.placeId != undefined) {
        url.searchParams.set("placeId", String(args.placeId));
    }
    if (args.page != undefined) {
        url.searchParams.set("page", String(args.page));
    }
    if (args.limit != undefined) {
        url.searchParams.set("limit", String(args.limit));
    }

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
    return handleResponse<SearchCommunitiesResponse>(response);
};

/////////////////////////// Membership tiers (read) ///////////////////////////

export type CommunityMembershipTierExtended = CommunityMembershipTier & {
    memberCount: number;
};

export type GetCommunityMembershipTiersArgs = {
    communityId: number;
};

export const getCommunityMembershipTiers = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityMembershipTiersArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}/tiers`;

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
    return handleResponse<CommunityMembershipTierExtended[]>(response);
};

/////////////////////////// Community gallery ///////////////////////////

export type AddCommunityGalleryImageArgs = {
    communityId: number;
    url: string;
    rank?: number;
};

export const addCommunityGalleryImage = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: AddCommunityGalleryImageArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/images`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            url: args.url,
            rank: args.rank,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityGalleryImage>(response);
};

export type UpdateCommunityGalleryImageRankArgs = {
    communityId: number;
    imageId: number;
    rank: number;
};

export const updateCommunityGalleryImageRank = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityGalleryImageRankArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/images/${args.imageId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            rank: args.rank,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityGalleryImage>(response);
};

export type RemoveCommunityGalleryImageArgs = {
    communityId: number;
    imageId: number;
};

export const removeCommunityGalleryImage = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: RemoveCommunityGalleryImageArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/images/${args.imageId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "DELETE",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<string>(response);
};

export type GetCommunityGalleryImagesArgs = {
    communityId: number;
};

export const getCommunityGalleryImages = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityGalleryImagesArgs) => {
    const url = copyURL(urlArg);
    url.pathname = `/communities/${args.communityId}/images`;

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
    return handleResponse<CommunityGalleryImage[]>(response);
};

/////////////////////////// Community prospects ///////////////////////////

export type AddProspectsToCommunityArgs = {
    communityId: number;
    accountIds: number[];
};

export const addProspectsToCommunity = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: AddProspectsToCommunityArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/prospects`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            accountIds: args.accountIds,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMember[]>(response);
};

export type ListCommunityProspectsArgs = {
    communityId: number;
    order?: "date_desc" | "date_asc" | "num_events" | "revenue" | "start_asc" | "start_desc";
    search?: string;
    // Restrict to prospects with an accepted RSVP for this event. The event must
    // belong to a calendar of this community.
    eventId?: number;
    page?: number;
    limit?: number;
};

export const listCommunityProspects = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: ListCommunityProspectsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/prospects`;
    setPaginationParams(url, args);
    if (args.order) {
        url.searchParams.set("order", args.order);
    }
    if (args.search) {
        url.searchParams.set("search", args.search);
    }
    if (args.eventId != null) {
        url.searchParams.set("eventId", String(args.eventId));
    }

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<PaginatedMemberRecords<CommunityMemberExtended>>(response);
};

/////////////////////////// Member updates ///////////////////////////

/**
 * @deprecated `PUT /secure/communities/{communityId}/members` only ever raises a
 * member's tier (and extends expiry) - it silently ignores a target tier ranked
 * below the current one. Use {@link updateCommunityMember}, which sets the tier
 * to exactly what was asked for, whether that is an upgrade, a downgrade or a
 * period change (SAT-5696).
 */
export type UpdateMembershipsArgs = {
    communityId: number;
    accountIds: number[];
    upgradeTierId?: number;
    extendUntil?: string;
};

/** @deprecated See {@link UpdateMembershipsArgs} - use {@link updateCommunityMember}. */
export const updateMemberships = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateMembershipsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            accountIds: args.accountIds,
            upgradeTierId: args.upgradeTierId,
            extendUntil: args.extendUntil,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMember[]>(response);
};

export type GetCommunityMemberArgs = {
    communityId: number;
    memberId: number;
};

// A single member with the detail the admin member list omits: their open
// subscriptions (and so their billing period) and open membership requests.
// Requires community management permission.
export const getCommunityMember = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityMemberArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members/${args.memberId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMember>(response);
};

export type UpdateCommunityMemberArgs = {
    communityId: number;
    memberId: number;
    tierId: number;
    // Required for paid tiers (the backend defaults to monthly when omitted) and
    // rejected for free ones. The target tier must actually price the period
    // asked for, or the change fails.
    period?: CommunityMembershipPeriod;
    // Records a payment the admin already collected off-platform. Paid tiers
    // only, and only for upgrades or period increases (a prospect getting a
    // paid tier counts). The backend creates the payment already `paid`.
    offlinePaymentInfo?: OfflinePaymentInfo;
};

export type OfflinePaymentInfo = {
    // Smallest currency unit (cents / sats), like every other payment amount.
    // Must be greater than 0.
    amount: number;
    // Defaults to the community's currency.
    currency?: OrderCurrency;
    // Defaults to OfflinePaymentMethod.OTHER.
    method?: OfflinePaymentMethod;
    // A URL from uploadFile; the backend takes no file itself.
    proofImageUrl?: string;
    // The day it was paid, YYYY-MM-DD, not in the future.
    paymentDate?: string;
    // The admin's note, max 500 characters. Stored as the payment's reviewNotes.
    reviewNotes?: string;
};

// The wire shape shared by every endpoint that takes an offlinePaymentInfo.
const toOfflinePaymentInfoBody = (info: OfflinePaymentInfo) => ({
    offlinePaymentAmount: info.amount,
    offlinePaymentCurrency: info.currency,
    offlinePaymentMethod: info.method,
    offlinePaymentProofImageUrl: info.proofImageUrl,
    offlinePaymentDate: info.paymentDate,
    offlinePaymentReviewNotes: info.reviewNotes,
});

/**
 * Sets one member's tier to exactly what was requested - an upgrade, a downgrade
 * or a period change on the same tier - unlike the deprecated bulk
 * {@link updateMemberships}, which only ever upgrades. The tier and/or period
 * must differ from the member's current ones, or the backend rejects the change.
 * The returned member carries `tierId` but no expanded `tier`/`account`, so use
 * it to confirm the new tier rather than to replace a member object.
 */
export const updateCommunityMember = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityMemberArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members/${args.memberId}`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            tierId: args.tierId,
            period: args.period,
            offlinePaymentInfo: args.offlinePaymentInfo &&
                toOfflinePaymentInfoBody(args.offlinePaymentInfo),
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMember>(response);
};

export type UpdateCommunityMemberAdminFieldsArgs = {
    communityId: number;
    memberId: number;
    // Only the fields present are written; omitting one leaves it untouched.
    // Pass an empty string to clear one. Backend column limits: altName and
    // altEmail 100 characters, altPhone 20, memo 500.
    altName?: string;
    altEmail?: string;
    altPhone?: string;
    memo?: string;
};

/**
 * Writes the admin-only annotations a community organiser keeps against a
 * member - an alternate name, email and phone, plus a free-text memo. These
 * are invisible to the member themselves: every self-service membership
 * endpoint strips them before responding.
 */
export const updateCommunityMemberAdminFields = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: UpdateCommunityMemberAdminFieldsArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members/${args.memberId}/admin-fields`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            altName: args.altName,
            altEmail: args.altEmail,
            altPhone: args.altPhone,
            memo: args.memo,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMember>(response);
};

export type GetCommunityMemberTimelineArgs = {
    communityId: number;
    memberId: number;
};

// A member's activity history, newest first and unpaginated. Requires
// community management permission.
export const getCommunityMemberTimeline = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: GetCommunityMemberTimelineArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/members/${args.memberId}/timeline`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "GET",
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityMemberTimelineEntry[]>(response);
};

export type InviteCommunityMembersArgs = {
    communityId: number;
    accountIds?: number[];
    emails?: string[];
};

/** Shared result shape of all three community invitation endpoints. */
export type CommunityInvitationResult = {
    invited: AccountSearchDTO[];
    alreadyMembers: AccountSearchDTO[];
    alreadyInvited: AccountSearchDTO[];
    failed: InvitationFailure[];
};

/**
 * @deprecated `POST /secure/communities/{communityId}/invitations` is superseded
 * by {@link inviteCommunityMembersByContacts} (SAT-5613), which captures a name
 * per invitee and carries a custom invitation message, email subject and tier.
 * It also accepts npubs for accounts that do not exist yet. Kept for callers
 * that have not migrated.
 */
export const inviteCommunityMembers = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: InviteCommunityMembersArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/invitations`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            accountIds: args.accountIds,
            emails: args.emails,
        }),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityInvitationResult>(response);
};

export type InviteCommunityMembersByContactsArgs = {
    communityId: number;
    contacts: InvitationContact[];
    invitationMessage?: string;
    emailSubject?: string;
    tierId?: number;
    options?: {
        signal: AbortSignal;
    };
};

/**
 * Invites up to `MAX_INVITATION_CONTACTS` people in one call, each identified by
 * email address, npub, or account ID (as a string). A batch larger than that is
 * rejected with a 400, so chunk before calling.
 */
export const inviteCommunityMembersByContacts = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (
    args: InviteCommunityMembersByContactsArgs,
): Promise<CommunityInvitationResult | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/invitations/contacts`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            contacts: args.contacts,
            invitationMessage: args.invitationMessage,
            emailSubject: args.emailSubject,
            tierId: args.tierId,
        }),
        signal: args.options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityInvitationResult>(response);
};

/** Result of importing contacts as prospects; nobody is invited. */
export type CommunityProspectImportResult = {
    /** Newly added as prospects. */
    imported: AccountSearchDTO[];
    /** Already had a prospect row, invited or not. */
    alreadyProspects: AccountSearchDTO[];
    /** Members with a tier, or community admins. */
    alreadyMembers: AccountSearchDTO[];
    failed: InvitationFailure[];
};

export type ImportCommunityProspectsByContactsArgs = {
    communityId: number;
    contacts: InvitationContact[];
    options?: {
        signal: AbortSignal;
    };
};

/**
 * Adds up to `MAX_INVITATION_CONTACTS` people as prospects without inviting them: no
 * email is sent and nobody is marked invited. Each contact is an email address, npub,
 * or account ID (as a string); accounts are created for unknown emails and npubs.
 * A batch larger than that is rejected with a 400, so chunk before calling.
 */
export const importCommunityProspectsByContacts = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (
    args: ImportCommunityProspectsByContactsArgs,
): Promise<CommunityProspectImportResult | Error> => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/prospects`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
            contacts: args.contacts,
        }),
        signal: args.options?.signal,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityProspectImportResult>(response);
};

export type InviteCommunityMembersCSVArgs = {
    communityId: number;
    file: File;
    invitationMessage?: string;
    emailSubject?: string;
    tierId?: number;
};

export const inviteCommunityMembersCSV = (
    urlArg: URL,
    getJwt: func_GetJwt,
) =>
async (args: InviteCommunityMembersCSVArgs) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = `/secure/communities/${args.communityId}/invitations/csv`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    // invitationMessage/emailSubject/tierId apply to the whole batch rather than
    // a single row, so they ride as sibling multipart fields next to the file.
    const formData = new FormData();
    formData.append("file", args.file);
    if (args.invitationMessage) {
        formData.append("invitationMessage", args.invitationMessage);
    }
    if (args.emailSubject) {
        formData.append("emailSubject", args.emailSubject);
    }
    if (args.tierId !== undefined) {
        formData.append("tierId", String(args.tierId));
    }

    const response = await safeFetch(url, {
        method: "POST",
        headers,
        body: formData,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<CommunityInvitationResult>(response);
};
