// Premium plans (Starter / Growth / Pro) and the account's subscription to them.
// Monetary amounts are in minor currency units (cents for USD).

// The set of allowances (limits and features) a plan grants. Several plans can share a level.
export type PlanAllowanceLevel = "starter" | "growth" | "pro";

// A subscription plan returned by `GET /plans`.
export type Plan = {
    readonly id: number;
    readonly name: string;
    readonly description?: string;
    readonly currency: string;
    readonly monthlyAmount?: number;
    readonly yearlyAmount?: number;
    readonly btcDiscountPercentage?: number;
    readonly rank: number;
    readonly trialDays: number;
    readonly isPaid: boolean;
    readonly isHidden: boolean;
    readonly isActive: boolean;
    readonly allowanceLevel: PlanAllowanceLevel;
    // Overrides the allowance level's platform fee (percent); absent = the level's fee.
    readonly platformFeePercent?: number;
    readonly createdAt: string;
    readonly updatedAt: string;
};

// The limits of a plan's allowance level, with the plan's fee override applied. -1 = unlimited.
export type PlanLimits = {
    readonly ownedCommunities: number;
    readonly membersPerCommunity: number;
    readonly prospectsPerCommunity: number;
    // Admins on top of the community owner.
    readonly communityCalendarAdmins: number;
    readonly checkInStaffPerEvent: number;
    readonly freeMembershipTiers: number;
    readonly paidMembershipTiers: number;
    // Events owned that haven't ended yet.
    readonly upcomingEvents: number;
    // Standalone calendars owned, not counting communities' linked calendars.
    readonly ownedCalendars: number;
    readonly addonsPerEvent: number;
    readonly platformFeePercent: number;
    readonly ticketEmbed: boolean;
    /** Styling the ticket embed to match the site it is on (Pro). */
    readonly ticketEmbedTheme: boolean;
    /** Events of the account's communities show the community's own top bar (Pro). */
    readonly communityBrandedEvents: boolean;
    /** "Get Started" button opening the membership checkout on another site (Pro). */
    readonly membershipEmbed: boolean;
    readonly mcpAccess: boolean;
};

// How much of the per-community limits one owned community uses.
export type CommunityPlanUsage = {
    readonly id: number;
    readonly name: string;
    readonly members: number;
    readonly prospects: number;
    readonly admins: number;
    readonly freeTiers: number;
    readonly paidTiers: number;
};

// An upcoming event and its validated check-in staff.
export type EventPlanUsage = {
    readonly id: number;
    readonly title: string;
    readonly start: string;
    readonly checkInStaff: number;
    readonly addons: number;
};

// Returned by `GET /secure/user/plans/usage`: the account's plan, its limits and what it uses.
export type PlanUsage = {
    readonly planName: string;
    readonly allowanceLevel: PlanAllowanceLevel;
    readonly limits: PlanLimits;
    readonly ownedCommunities: number;
    // Owned communities, oldest first.
    readonly communities: CommunityPlanUsage[];
    // How many calendars the account owns, not counting communities' linked calendars
    // (limits.ownedCalendars).
    readonly ownedCalendars: number;
    // How many events not ended yet the account owns (limits.upcomingEvents).
    readonly upcomingEvents: number;
    // Events not ended yet, soonest first, at most 50.
    readonly events: EventPlanUsage[];
};

export type PlanPeriod = "monthly" | "annual";
export type PlanPaymentMethod = "stripe" | "lightning" | "onchain";
export type PlanSubscriptionStatus = "pending_payment" | "active" | "past_due" | "cancelled" | (string & {});

// A change scheduled on an active subscription for the end of its billing period
// (a downgrade, or a switch between monthly and annual).
export type PlanSubscriptionChange = {
    id: number;
    changeType: "plan_change" | "period_change" | (string & {});
    status: "pending" | "applied" | "cancelled" | (string & {});
    newPlanId?: number;
    newPlan?: Plan;
    newPeriod?: PlanPeriod;
};

export type PlanSubscription = {
    id: number;
    planId: number;
    period: PlanPeriod;
    status: PlanSubscriptionStatus;
    currentPeriodEnd?: string;
    cancelAtPeriodEnd?: boolean;
    // "offline" for subscriptions granted by Satlantis (no payment, not renewable by the account).
    paymentMethod?: PlanPaymentMethod | "offline" | (string & {});
    amount?: number;
    currency?: string;
    // Used instead of `amount` for the single next charge (a coupon's first period, an upgrade's
    // prorated credit), in the same currency; cleared once that charge resolves.
    nextChargeAmountOverride?: number | null;
    cardLast4?: string;
    cardBrand?: string;
    cardExpMonth?: number;
    cardExpYear?: number;
    scheduledChanges?: PlanSubscriptionChange[];
};

// The account's plan (`GET /secure/user/plans`). Accounts without a record get Starter.
export type PlanMember = {
    accountId: number;
    planId: number;
    plan: Plan;
    openPlanSubscriptions?: PlanSubscription[];
};

export type PlanCouponPreview = {
    valid: boolean;
    errorCode?: string;
    error?: string;
    couponCode?: string;
    totalDiscount?: number;
    finalTotal?: number;
    originalTotal?: number;
    currency?: string;
};

export type PlanCardSetup = {
    subscriptionId: number;
    clientSecret: string;
    setupIntentId: string;
    stripeCustomerId: string;
    stripePublishableKey: string;
};

export type PlanCardSetupConfirmation = {
    setupIntentStatus: string;
    subscription: PlanSubscription;
};

export type PlanLightningInvoice = {
    subscriptionId: number;
    paymentRequest: string;
    paymentHash: string;
    amountSats: number;
};

export type PlanOnchainPayment = {
    subscriptionId: number;
    address: string;
    paymentUri: string;
    amountSats: number;
    receivedSats: number;
    remainingSats: number;
    expiresAt: string;
};

// State of a subscription's latest payment, whatever its method.
export type PlanPaymentStatus = {
    subscriptionId: number;
    subscriptionStatus: PlanSubscriptionStatus;
    paymentId: number;
    paymentMethod: PlanPaymentMethod;
    status: "pending" | "paid" | "failed" | "expired" | (string & {});
    amount: number;
    currency: string;
    expiresAt?: string | null;
    paidAt?: string | null;
    failedAt?: string | null;
    paymentRequest?: string;
    onchainAddress?: string;
    onchainUri?: string;
    onchainTxId?: string;
    onchainConfirmations?: number;
    onchainReceivedSats?: number;
    onchainRemainingSats?: number;
};
