import type { func_GetJwt } from "../sdk.ts";
import { copyURL, handleResponse } from "../helpers/_helper.ts";
import { safeFetch } from "../helpers/safe-fetch.ts";
import type {
    Plan,
    PlanAllowanceLevel,
    PlanCardSetup,
    PlanCardSetupConfirmation,
    PlanCouponPreview,
    PlanLightningInvoice,
    PlanMember,
    PlanOnchainPayment,
    PlanPaymentMethod,
    PlanPaymentStatus,
    PlanPeriod,
    PlanSubscription,
    PlanUsage,
} from "../models/premium.ts";

// Premium plans: listing, the account's current plan, subscribing (upgrade or scheduled
// downgrade) and paying for a subscription by card (Stripe) or Bitcoin.

type Method = "GET" | "POST" | "PUT" | "DELETE";

// Authenticated JSON request shared by the secure premium routes below.
async function secureRequest<T extends {}>(
    urlArg: URL,
    getJwt: func_GetJwt,
    method: Method,
    pathname: string,
    body?: unknown,
) {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }
    const url = copyURL(urlArg);
    url.pathname = pathname;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);
    if (body !== undefined) headers.set("Content-Type", "application/json");

    const response = await safeFetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<T>(response);
}

export type GetPlansArgs = {
    // Platform admins only: also return hidden plans. Sends the JWT; for anyone else the api
    // ignores it and hidden plans stay out.
    includeHidden?: boolean;
};

// GET /plans — every plan except hidden ones, including inactive ones (check `isActive`).
export const getPlans = (urlArg: URL, getJwt: func_GetJwt) => async (args?: GetPlansArgs) => {
    const url = copyURL(urlArg);
    url.pathname = "/plans";

    const headers = new Headers();
    if (args?.includeHidden) {
        url.searchParams.set("includeHidden", "true");
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }

    const response = await safeFetch(url, { headers });
    if (response instanceof Error) {
        return response;
    }

    return handleResponse<Plan[]>(response);
};

// GET /secure/user/plans — the signed-in account's plan with its open subscriptions.
export const getUserPlan = (urlArg: URL, getJwt: func_GetJwt) => async () =>
    secureRequest<PlanMember>(urlArg, getJwt, "GET", "/secure/user/plans");

// GET /secure/user/plans/usage — the signed-in account's plan limits and how much of each it uses
// (owned communities, per community and per upcoming event), counted as the api's limit checks count.
export const getUserPlanUsage = (urlArg: URL, getJwt: func_GetJwt) => async () =>
    secureRequest<PlanUsage>(urlArg, getJwt, "GET", "/secure/user/plans/usage");

export type PreviewPlanCouponArgs = {
    planId: number;
    period: PlanPeriod;
    couponCode: string;
};

// POST /plans/coupon/preview — validates a coupon and returns the discounted total. Public, but
// sends the JWT when signed in so the single-use check runs against the account.
export const previewPlanCoupon =
    (urlArg: URL, getJwt?: func_GetJwt) => async (args: PreviewPlanCouponArgs) => {
        const url = copyURL(urlArg);
        url.pathname = "/plans/coupon/preview";

        const headers = new Headers();
        headers.set("Content-Type", "application/json");
        const jwtToken = getJwt?.() ?? "";
        if (jwtToken !== "") {
            headers.set("Authorization", `Bearer ${jwtToken}`);
        }

        const response = await safeFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(args),
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<PlanCouponPreview>(response);
    };

export type SubscribeToPlanArgs = {
    planId: number;
    // Required for paid plans; omitted to schedule a move to the unpaid Starter plan.
    period?: PlanPeriod;
    paymentMethod?: PlanPaymentMethod;
    couponCode?: string;
};

// POST /secure/plans/{planId}/subscribe — a higher-ranked paid plan creates a pending-payment
// subscription (replacing any earlier pending one); a lower-ranked plan, or the same plan with
// the other period, is scheduled for the end of the current billing period.
export const subscribeToPlan = (urlArg: URL, getJwt: func_GetJwt) => async (args: SubscribeToPlanArgs) => {
    const { planId, ...body } = args;
    return secureRequest<PlanMember>(urlArg, getJwt, "POST", `/secure/plans/${planId}/subscribe`, body);
};

export type PlanSubscriptionArgs = {
    subscriptionId: number;
};

// DELETE /secure/plans/subscriptions/{id}/scheduled-change — drops a pending downgrade or
// period change. Returns an empty object (204).
export const cancelScheduledPlanChange =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: PlanSubscriptionArgs) =>
        secureRequest<Record<string, never>>(
            urlArg,
            getJwt,
            "DELETE",
            `/secure/plans/subscriptions/${args.subscriptionId}/scheduled-change`,
        );

export type ModifyPlanSubscriptionArgs = PlanSubscriptionArgs & {
    // true turns auto-renewal off (the plan ends at period end), false turns it back on.
    cancelAtPeriodEnd?: boolean;
    // Re-derives the renewal amount (BTC discount for lightning/onchain) and drops any saved card.
    paymentMethod?: PlanPaymentMethod;
};

// PUT /secure/plans/subscriptions/{id} — changes auto-renewal and/or the payment method of the
// account's active plan subscription. At least one field is required.
export const modifyPlanSubscription =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: ModifyPlanSubscriptionArgs) => {
        const { subscriptionId, ...body } = args;
        return secureRequest<PlanSubscription>(
            urlArg,
            getJwt,
            "PUT",
            `/secure/plans/subscriptions/${subscriptionId}`,
            body,
        );
    };

// POST /secure/plans/subscriptions/{id}/setup-intent — starts saving a card with Stripe.
export const startPlanCardSetup = (urlArg: URL, getJwt: func_GetJwt) => async (args: PlanSubscriptionArgs) =>
    secureRequest<PlanCardSetup>(
        urlArg,
        getJwt,
        "POST",
        `/secure/plans/subscriptions/${args.subscriptionId}/setup-intent`,
    );

export type ConfirmPlanCardSetupArgs = PlanSubscriptionArgs & {
    setupIntentId: string;
};

// POST /secure/plans/subscriptions/{id}/setup-intent/confirm — after Stripe confirmed the card,
// charges it and returns the updated subscription.
export const confirmPlanCardSetup =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: ConfirmPlanCardSetupArgs) =>
        secureRequest<PlanCardSetupConfirmation>(
            urlArg,
            getJwt,
            "POST",
            `/secure/plans/subscriptions/${args.subscriptionId}/setup-intent/confirm`,
            { setupIntentId: args.setupIntentId },
        );

// POST /secure/plans/subscriptions/{id}/lightning-invoice — a Lightning invoice for the payment.
export const startPlanLightningInvoice =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: PlanSubscriptionArgs) =>
        secureRequest<PlanLightningInvoice>(
            urlArg,
            getJwt,
            "POST",
            `/secure/plans/subscriptions/${args.subscriptionId}/lightning-invoice`,
        );

// POST /secure/plans/subscriptions/{id}/onchain-address — an on-chain address for the payment.
export const startPlanOnchainPayment =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: PlanSubscriptionArgs) =>
        secureRequest<PlanOnchainPayment>(
            urlArg,
            getJwt,
            "POST",
            `/secure/plans/subscriptions/${args.subscriptionId}/onchain-address`,
        );

// GET /secure/plans/subscriptions/{id}/payment — state of the subscription's latest payment.
export const getPlanPaymentStatus =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: PlanSubscriptionArgs) =>
        secureRequest<PlanPaymentStatus>(
            urlArg,
            getJwt,
            "GET",
            `/secure/plans/subscriptions/${args.subscriptionId}/payment`,
        );

// The plan fields platform admins can set. The name and the rank are not editable.
export type PlanFieldsArgs = {
    description?: string | null;
    currency: string;
    // Amounts are in minor units (cents); PYG and BTC are whole units.
    monthlyAmount?: number | null;
    yearlyAmount?: number | null;
    // 0-100.
    btcDiscountPercentage?: number | null;
    isPaid: boolean;
    isHidden: boolean;
    isActive: boolean;
    trialDays: number;
    // The set of limits the plan grants. Required.
    allowanceLevel: PlanAllowanceLevel;
    // Overrides the level's platform fee, 0-100; null = the level's fee.
    platformFeePercent?: number | null;
};

export type UpdatePlanArgs = PlanFieldsArgs & {
    planId: number;
};

// PUT /secure/admin/plans/{planId} — platform admins only. Replaces the editable fields (a field
// left out is cleared or reset). 403 for the Starter plan, which can't be edited.
export const updatePlan = (urlArg: URL, getJwt: func_GetJwt) => async (args: UpdatePlanArgs) => {
    const { planId, ...body } = args;
    return secureRequest<Plan>(urlArg, getJwt, "PUT", `/secure/admin/plans/${planId}`, body);
};

export type CreatePlanArgs = PlanFieldsArgs & {
    // Must not match an existing plan, case-insensitive (409). Can't be changed later.
    name: string;
};

// POST /secure/admin/plans — platform admins only. The plan is added last (highest rank) and
// starts hidden and inactive, whatever `isHidden` and `isActive` say.
export const createPlan = (urlArg: URL, getJwt: func_GetJwt) => async (args: CreatePlanArgs) =>
    secureRequest<Plan>(urlArg, getJwt, "POST", "/secure/admin/plans", args);
