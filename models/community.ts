import type { AccountDTO, AccountMiniDTO, SearchAccountDTO } from "@satlantis/api-client";
import type { PublicAccount } from "./account.ts";
import type { AnnouncementDeliveryStatus, Calendar } from "./calendar.ts";
import type { OfflinePaymentMethod, PaymentMethod, PaymentStatus, RefundStatus } from "./order.ts";
import type { OrderCurrency } from "./ticketing.ts";

export type Community = {
    id: number;
    name: string;
    bio?: string; // shown in the public view
    blurb?: string; // shown in the member view
    notice?: string; // shown in the member view, not returned in the public view
    // When set, new members must accept these terms (acceptTerms) when requesting to join.
    termsAndConditions?: string;
    description?: string;
    banner?: string;
    accountId: number;
    account?: AccountDTO;
    faq?: CommunityFAQ[];
    socialLinks: Record<string, unknown>;
    chatLinks?: Record<string, unknown>; // shown in the member view, not returned in the public view
    registrationQuestions?: Record<string, unknown> | null; // default for tiers without their own
    externalStep?: CommunityTierExternalStep | null; // default for tiers without their own
    memberCount?: number;
    tiers?: CommunityMembershipTier[];
    gallery?: CommunityGalleryImage[];
    calendars?: Calendar[];
    theme?: CommunityTheme;
    /** The community page's own font style; unset means the default. */
    fontStyle?: FontStyleSlug;
    /** The community page's own background texture; unset means none. */
    backgroundTexture?: BackgroundTextureSlug;
    members?: CommunityMember[];
    newsletters?: CommunityNewsletter[];
    sampleMembers: SearchAccountDTO[]; // a sample top-N subset (ranked by follower count)
    /** GET /communities/{id} only: the owner's plan allows embedding the membership checkout on another site (Pro). */
    membershipEmbedEnabled?: boolean;
    /** GET /communities/{id} only: page titles and link previews carry the community's name instead of Satlantis' (Pro). */
    brandedPages?: boolean;
    logo?: string;
    whopId?: string;
    // Curated by Satlantis staff via mark/unmarkCommunityAsFeatured; drives the
    // Featured Communities carousel. Present on GET /communities/{id} (the
    // response embeds the full model) but absent from the discovery DTO below.
    featured?: boolean;
    /** Kept out of public listings (discover, search, carousels, profiles); the page stays reachable by link. Set via updateCommunityListing. */
    isUnlisted?: boolean;
    // Community-level currency (USD default). Source of truth for all paid tier pricing;
    // tiers no longer store their own currency. Changed via changeCommunityCurrency.
    currency?: OrderCurrency | null;
    // Payment methods the community accepts, independent of the pricing currency.
    // "lightning" => accepts BTC even when currency is fiat; "stripe" => accepts fiat
    // even when currency is BTC. Defaults to ["stripe"] (["lightning"] for BTC currency).
    paymentMethods?: PaymentMethod[];
};

/**
 * The trimmed community shape the discovery endpoints return. Strictly narrower
 * than `Community` — every field absent here is `undefined` at runtime.
 */
export type CommunityDTO = {
    id: number;
    accountId: number;
    /** The community owner. */
    account?: AccountMiniDTO;
    name: string;
    bio?: string;
    description?: string;
    banner?: string;
    logo?: string;
    memberCount: number | null;
    /** Distinct events listed in the community's calendars; absent if the count failed. */
    eventCount?: number;
    upcomingEventCount?: number;
    calendars?: Calendar[];
    whopId?: string;
    /** Only platform admins get unlisted communities in search results. */
    isUnlisted?: boolean;
    createdAt: string;
    /** Absent from api builds older than the field. */
    updatedAt?: string;
};

/** The querying account's relationship to a community, highest first. */
export type CommunityRole = "owner" | "admin" | "member";

/**
 * A `CommunityDTO` annotated with the queried account's role — the caller's own
 * for `/secure/user/communities`, the target account's for the public
 * `/account/{npub}/communities`.
 */
export type UserCommunity = CommunityDTO & {
    role: CommunityRole;
};

/** Font styles an organizer can pick for a community or event page (see the api's models.FontStyles). */
export const FONT_STYLE_SLUGS = [
    "metro",
    "grid",
    "clean",
    "studio",
    "gazette",
    "hearth",
    "signal",
    "terminal",
    "sunny",
] as const;

export type FontStyleSlug = (typeof FONT_STYLE_SLUGS)[number];

/** Background textures an organizer can lay over a community or event page (see the api's models.BackgroundTextures). */
export const BACKGROUND_TEXTURE_SLUGS = ["grain", "dots", "grid", "lines", "glow"] as const;

export type BackgroundTextureSlug = (typeof BACKGROUND_TEXTURE_SLUGS)[number];

export type CommunityTheme = {
    id: number;
    name: string;
    backgroundColor: string;
    foregroundColor: string;
    rank?: number;
};

export type CommunityFAQ = {
    question: string;
    answer: string;
};

export interface CommunityGalleryImage {
    id: number;
    communityId: number;
    url: string;
    rank: number;
    createdAt: string;
}

// An extra step outside Satlantis (e.g. booking a call) applicants confirm with a checkbox.
export type CommunityTierExternalStep = {
    title: string;
    instructions: string;
    url: string;
};

export interface CommunityMembershipTier {
    id: number;
    communityId: number;
    community?: Community;
    name: string;
    description?: string;
    blurb?: string;
    buttonText?: string;
    memberGreeting?: string; // admins only; overrides the community member greeting (blurb) for this tier's members
    chatLinks?: Record<string, string>; // admins only; overrides the community chat links for this tier's members
    externalStep?: CommunityTierExternalStep | null; // with registrationQuestions, overrides the community's defaults (admins see the raw values)
    registrationQuestions?: Record<string, unknown>;
    isGated: boolean;
    isPaid: boolean;
    isRecommended: boolean;
    isHidden: boolean;
    currency?: OrderCurrency | null;
    monthlyAmount?: number | null;
    quarterlyAmount?: number | null;
    yearlyAmount?: number | null;
    trialDays?: number | null;
    rank: number;
    createdAt: string;
    updatedAt: string;
}

export enum NewsletterStatus {
    DRAFT = "draft",
    SCHEDULED = "scheduled",
    SENDING = "sending",
    SENT = "sent",
    FAILED = "failed",
}

export type CommunityNewsletter = {
    id: number;
    communityId: number;
    community?: Community;
    accountId: number;
    account?: AccountDTO;
    contentJson?: Record<string, unknown>;
    contentHtml?: string;
    subject: string;
    status: NewsletterStatus;
    // Listed on the community page for members of the tiers it was sent to (false = hidden there).
    toMemberView: boolean;
    scheduledFor?: string;
    sentAt?: string;
    createdAt: string;
    updatedAt: string;
};

// How many of an audience segment a newsletter was already sent to.
export interface NewsletterAudienceSegmentReach {
    // Membership tier; 0 = prospects (members with no tier). Unused for admins.
    tierId: number;
    // Members of the segment who can get a newsletter.
    total: number;
    // Of them, already sent this newsletter (they are skipped when it is sent again).
    sent: number;
}

// GET .../newsletters/{id}/audience-reach, community admins only.
export interface NewsletterAudienceReach {
    segments: NewsletterAudienceSegmentReach[];
    admins: NewsletterAudienceSegmentReach;
}

// What a newsletter's personal unsubscribe link is for (GET /newsletters/unsubscribe/{token}).
export interface NewsletterSubscription {
    communityId: number;
    communityName: string;
    // Whether the person still gets the community's newsletters.
    subscribed: boolean;
    // Whether they are an admin of the community: unsubscribing is refused with a 403.
    isAdmin?: boolean;
}

// How a newsletter reached one member by email (GET .../newsletters/{id}/deliveries, community admins only).
export interface NewsletterRecipientDelivery {
    account: PublicAccount;
    // Address the email went to.
    email?: string;
    // Same statuses as an announcement email.
    status: AnnouncementDeliveryStatus;
    statusReason?: string;
    sentAt: string;
    // When the receiving server accepted the email.
    deliveredAt?: string;
    // First open (needs the recipient's mail app to load images).
    openedAt?: string;
}

// How far a community_members row has ever progressed toward membership. The
// backend only ever raises this value (a former member stays MEMBER, a rejected
// applicant stays MEMBERSHIP_REQUESTED), so it describes provenance rather than
// current state — use the membership requests for live pending statuses.
export enum CommunityMemberEngagementStage {
    UNKNOWN = "unknown",
    IMPORTED_CONTACT = "imported_contact",
    INVITED = "invited",
    EVENT_ATTENDEE = "event_attendee",
    CALENDAR_SUBSCRIBER = "calendar_subscriber",
    MEMBERSHIP_REQUESTED = "membership_requested",
    MEMBER = "member",
}

export type CommunityMember = {
    id: number;
    communityId: number;
    community?: Community;
    accountId: number;
    account: AccountDTO;
    tierId?: number | null;
    tier?: CommunityMembershipTier | null;
    openSubscriptions?: CommunityMembershipSubscription[] | null;
    openRequests?: CommunityMembershipRequest[] | null;
    registrationAnswers?: Record<string, unknown> | null;
    startDate?: string | null;
    expiryDate?: string | null;
    isExpired?: boolean;
    isBanned?: boolean;
    isCommunityAdmin?: boolean;
    adminInvitationReceivedAt?: string | null;
    adminInvitationAcceptedAt?: string | null;
    adminInvitationDeclinedAt?: string | null;
    isInvited?: boolean | null;
    engagementStage?: CommunityMemberEngagementStage;
    // When they opted out of the community's newsletters; absent while they get them.
    newsletterUnsubscribedAt?: string | null;
    // Admin-only annotations, editable through
    // `updateCommunityMemberAdminFields`. Stripped from every self-service
    // response, so they only ever arrive on admin listings and detail reads.
    altName?: string;
    altEmail?: string;
    altPhone?: string;
    memo?: string;
    createdAt: string;
    updatedAt: string;
};

// One entry in a member's activity timeline. The backend renders each event to
// a human-readable sentence rather than a typed payload, so there is no kind
// discriminator and no id to link back to the underlying event.
export type CommunityMemberTimelineEntry = {
    timestamp: string;
    description: string;
};

export type CommunityUserPermission = CommunityMember & {
    tierId?: number | null;
    isCommunityAdmin: boolean;
};

// Community organizer roles live in the `account_community_roles` table,
// separate from membership. Only "admin" is supported initially; more role
// types can be added here as the backend grows them.
export type AccountCommunityRoleType = "admin";

export type AccountCommunityRole = {
    accountId: number;
    account: AccountDTO;
    communityId: number;
    community?: Community;
    type: AccountCommunityRoleType;
    invitationReceivedAt?: string | null;
    invitationAcceptedAt?: string | null;
    invitationDeclinedAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type Theme = {
    id: number;
    name: string;
    backgroundColor: string;
    foregroundColor: string;
    rank?: number;
};

export enum CommunityMembershipPeriod {
    MONTHLY = "monthly",
    QUARTERLY = "quarterly",
    ANNUAL = "annual",
}

export enum CommunityMembershipRequestStatus {
    PENDING = "pending",
    ACCEPTED = "accepted",
    REJECTED = "rejected",
    CANCELLED = "cancelled",
    IMPLEMENTED = "implemented",
}

export enum CommunityMembershipRequestType {
    NEW = "new",
    UPGRADE = "upgrade",
    DOWNGRADE = "downgrade",
    PERIOD_CHANGE = "period_change",
}

export enum CommunityMembershipSubscriptionStatus {
    PENDING_APPROVAL = "pending_approval",
    PENDING_PAYMENT = "pending_payment",
    ACTIVE = "active",
    PAST_DUE = "past_due",
    CANCELLED = "cancelled",
    EXPIRED = "expired",
}

export type CommunityMembershipRequest = {
    id: number;
    communityId: number;
    accountId: number;
    account?: AccountDTO;
    type?: CommunityMembershipRequestType;
    currentTierId?: number | null;
    currentTier?: CommunityMembershipTier | null;
    requestedTierId: number;
    requestedTier?: CommunityMembershipTier | null;
    status: CommunityMembershipRequestStatus;
    registrationAnswers?: Record<string, unknown> | null;
    termsAcceptedAt?: string | null; // when the requester accepted the community's terms and conditions
    externalStepConfirmedAt?: string | null; // when the requester confirmed the tier's external step (self-declared)
    reviewedByAccountId?: number | null;
    reviewedByAccount?: AccountDTO | null;
    reviewNotes?: string | null;
    reviewedAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type CommunityMembershipSubscription = {
    id: number;
    communityId: number;
    accountId: number;
    tierId: number;
    status: CommunityMembershipSubscriptionStatus;
    period: CommunityMembershipPeriod;
    paymentMethod?: PaymentMethod | null;
    cancelAtPeriodEnd?: boolean;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
    // Price in the payment method's currency as of the last charge (or the
    // last paymentMethod change): sats for BTC, cents for fiat. Repriced when
    // the payment method changes.
    amount?: number | null;
    currency?: OrderCurrency | null;
    // Listed tier price the subscription was taken at, in the community's
    // currency. Fixed for the life of the subscription — use it for display.
    listAmount?: number | null;
    listCurrency?: OrderCurrency | null;
    // Set when a coupon discounts the first charge only: the amount that
    // charge will be, in `currency`.
    nextChargeAmountOverride?: number | null;
    couponId?: number | null;
    couponDiscountAmount?: number | null;
    metadata?: Record<string, unknown> | null;
    cardLast4?: string;
    cardBrand?: string;
    cardExpMonth?: number;
    cardExpYear?: number;
    createdAt: string;
    updatedAt: string;
};

// Response of POST /secure/communities/{id}/payment-links. `paymentLink` is an
// absolute web URL with no token; the backend does not return it again later.
// `emailError` arrives on a 200: the link and pending_payment subscription exist,
// only the email send failed (the in-app notification was already sent).
export type CreateMembershipPaymentLinkResponse = {
    subscription: CommunityMembershipSubscription;
    paymentLink: string;
    emailError?: string;
};

// Response of POST /communities/{id}/coupon/preview. Always 200 for coupon
// problems: check `valid` and read `error`. Amounts are in minor units. A coupon
// covering the full price comes back valid with `finalTotal: 0`.
export type CommunityCouponPreview = {
    valid: boolean;
    errorCode?: string;
    error?: string;
    couponCode?: string;
    discountType?: string;
    totalDiscount?: number;
    finalTotal?: number;
    originalTotal?: number;
    currency?: string;
};

export type CommunityMembershipSubscriptionChange = {
    id: number;
    subscriptionId: number;
    period?: CommunityMembershipPeriod | null;
    paymentMethod?: PaymentMethod | null;
    effectiveAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type CommunityMembershipPayment = {
    id: number;
    subscriptionId: number;
    paymentMethod?: PaymentMethod | null;
    status: PaymentStatus;
    amount: number;
    currency: OrderCurrency;
    // The period this payment covers. Set once it is paid; for offline payments
    // that is when an admin confirms, so these stay empty while SUBMITTED.
    billingPeriodStart?: string | null;
    billingPeriodEnd?: string | null;
    cardLast4?: string;
    cardBrand?: string;
    // Address used at purchase. For lightning payments the BE backfills this
    // with the member's derived Satlantis wallet address ({username}@satlantis.io)
    // whenever the buyer didn't supply an external one — it is rarely null in
    // practice, and a @satlantis.io value here is NOT a signal to route a
    // refund externally (it's the same wallet the free refund path already
    // credits). Null for non-lightning payments.
    lightningAddress?: string | null;
    lightningPreimage?: string;
    // On-chain rail only. `onchainReceivedSats` accumulates partial payments to
    // `onchainAddress`; `expiresAt` is when that address stops being watched.
    onchainAddress?: string | null;
    onchainTxId?: string | null;
    onchainConfirmations?: number | null;
    onchainReceivedSats?: number | null;
    expiresAt?: string | null;
    stripePaymentIntentId?: string;
    // What a coupon took off this charge, in the payment's smallest unit.
    couponDiscountAmount?: number | null;
    // Offline payments only (paymentMethod OFFLINE): how it was paid, the
    // uploaded proof, and the notes from the member's submission and the
    // admin's review.
    offlinePaymentMethod?: OfflinePaymentMethod | null;
    // The day the member says they paid (date only), and when they submitted it.
    offlinePaymentDate?: string | null;
    submittedAt?: string | null;
    proofImageUrl?: string | null;
    submitNotes?: string | null;
    reviewNotes?: string | null;
    paidAt?: string;
    createdAt: string;
    updatedAt: string;
};

export type CommunityMembershipRefund = {
    id: number;
    paymentId: number;
    amount: number;
    currency: OrderCurrency;
    fee?: number;
    reason?: string;
    refundMethod?: string;
    lightningPreimage?: string;
    status: RefundStatus;
    processedAt?: string;
    failedAt?: string;
    failureReason?: string;
    createdAt: string;
};

// Subscription with its relations (buyer identity, tier) populated, as returned
// by GET /communities/{id}/subscriptions/{subscriptionId}. Relation fields are
// optional because the backend only fills the ones it preloads.
export type CommunityMembershipSubscriptionDetail =
    & CommunityMembershipSubscription
    & {
        account?: AccountDTO | null;
        member?: CommunityMember | null;
        tier?: CommunityMembershipTier | null;
        payments?: CommunityMembershipPayment[] | null;
    };

// Payment as returned by GET /secure/communities/{id}/financials/transactions.
export type CommunityFinancialTransactionPayment = CommunityMembershipPayment & {
    subscription?: CommunityMembershipSubscriptionDetail | null;
    refunds?: CommunityMembershipRefund[] | null;
};

export type CommunityFinancialTransactionKind = "payment" | "refund" | "reimbursement";

// Platform fees Satlantis paid back to the community offline. Amount in minor units (sats for BTC).
export type CommunityHostReimbursement = {
    id: number;
    amount: number;
    currency: string;
    reimbursedAt: string;
};

export type CommunityFinancialTransaction = {
    type: CommunityFinancialTransactionKind;
    timestamp: string;
    payment?: CommunityFinancialTransactionPayment | null;
    refund?:
        | (CommunityMembershipRefund & {
            payment?: CommunityFinancialTransactionPayment | null;
        })
        | null;
    // Set on type "reimbursement" rows (which have no payment); only listed when no status filter is given.
    reimbursement?: CommunityHostReimbursement | null;
    // Resolved server-side from the payment's subscription (displayName →
    // name → nip05 → username → shortened npub). Empty string when the
    // backend can't resolve them; absent on pre-2026-07-10 deploys.
    tierName?: string;
    accountName?: string;
    // Set on rows in sats: their value (minor units) in the community's currency, USD for a
    // community priced in BTC, at the BTC rate of the payment's time.
    fiatAmount?: number;
    fiatCurrency?: string;
    // Set in a member's transactions (not the community-wide list), on payment rows a coupon was
    // applied to; named as on event order items. The amount it took off is the payment's
    // `couponDiscountAmount`. The percentage is absent for fixed-amount coupons and when it no
    // longer explains that amount (e.g. the coupon was edited since).
    couponCode?: string;
    couponDiscountPercent?: number;
    // Price before the coupon, in the payment's currency (minor units).
    originalPrice?: number;
};

export type CommunityFinancialTransactionsResponse = {
    page: number;
    limit: number;
    total: number;
    transactions: CommunityFinancialTransaction[];
};

// GET /secure/communities/{id}/financials/summary. Fiat and total amounts are
// integers in the community's master currency's smallest unit (cents / sats) at
// the current exchange rate; `currency` names that master currency. The BTC-rail
// figures (`btcEarnings` / `totalBTCEarnings`) are raw satoshis and are NOT
// converted to the master currency — SAT-5705 changed that.
export type CommunityTierStats = {
    tierId: number;
    name: string;
    rank: number;
    members: number;
    mrr: number;
    totalEarnings: number;
    // Non-BTC payments, converted to the master currency. Absent on deploys
    // predating SAT-5705.
    totalFiatEarnings?: number;
    totalBTCEarnings: number;
};

export type CommunityMonthlyStats = {
    month: string; // "YYYY-MM"
    // Fiat + BTC for the month, converted to the master currency. This replaced
    // `revenue` in SAT-5705, so it's absent on deploys predating that; read it
    // as `totalEarnings ?? revenue`.
    totalEarnings?: number;
    // Non-BTC payments for the month, converted to the master currency. Added
    // in SAT-5705.
    fiatEarnings?: number;
    /** @deprecated Renamed to `totalEarnings` in SAT-5705; only older deploys still send it. */
    revenue?: number;
    // Raw satoshis collected via the BTC rail this month, unconverted.
    btcEarnings: number;
    activeSubscriptions: number;
    terminatedSubscriptions: number;
    // Revenue-weighted churn for the month as a fraction (0..1):
    // terminatedRevenue / (activeRevenue + terminatedRevenue), where each
    // subscription contributes its recurring plan value (monthly amount, or
    // 1/12th of an annual one). 0 when there's no plan revenue to attribute.
    // Absent on deploys predating SAT-5471.
    churnRate?: number;
};

export type CommunityFinancialSummary = {
    currency: OrderCurrency;
    mrr: number;
    // MRR split by rail — fiat in the master currency's minor unit, BTC in sats.
    // Absent on deploys predating SAT-5705.
    mrrFiat?: number;
    mrrBTC?: number;
    totalEarnings: number;
    // Cumulative non-BTC earnings, converted to the master currency. Absent on
    // deploys predating SAT-5705.
    totalFiatEarnings?: number;
    totalBTCEarnings: number;
    activeSubscriptions: number;
    /** @deprecated Dropped from the payload in SAT-5705; only older deploys still send it. */
    terminatedSubscriptions?: number;
    // Churn for the most recent month as a 0..1 fraction, same definition as
    // CommunityMonthlyStats.churnRate. Added in SAT-5705 — before it, the only
    // source was the last `monthlyStats` entry.
    lastMonthChurnRate?: number;
    tierStats?: CommunityTierStats[] | null;
    monthlyStats?: CommunityMonthlyStats[] | null;
};

// The community's lightning wallet, as returned by
// GET /secure/communities/{communityId}/wallet. `balance` is in sats and is
// the spendable balance refunds are drawn from — distinct from
// CommunityFinancialSummary.totalBTCEarnings, which is cumulative earnings.
// The endpoint is owner-gated (community owner or Satlantis platform admin),
// so a community admin who is not the owner gets a 403 here even though the
// refund endpoints accept them.
export type CommunityWalletInfo = {
    id: number;
    communityId: number;
    communityName: string;
    communityLogo: string;
    balance: number;
    balanceUsd?: number | null;
    lightningAddress?: string | null;
    currency: string;
    createdAt: string;
};

// Payment annotated with its subscription's tier name, as returned by
// GET /secure/user/communities/{communityId}/payments. tierName is "" when
// the backend can't resolve the tier.
export type CommunityMembershipPaymentWithTier = CommunityMembershipPayment & {
    tierName: string;
    // What a card charge was raised by to reach Stripe's minimum, in the
    // payment's smallest unit. Already included in `amount`.
    cardMinimumTopUp?: number | null;
};

export type UserCommunityMembershipPaymentsResponse = {
    page: number;
    limit: number;
    total: number;
    payments: CommunityMembershipPaymentWithTier[];
};
