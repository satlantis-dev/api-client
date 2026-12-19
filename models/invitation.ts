import type { PublicAccount } from "./account.ts";
import type { AnnouncementChannelDelivery, AnnouncementDeliveryStatus } from "./calendar.ts";

/**
 * Primitives shared by the event and community invitation endpoints. Mirrors
 * the backend's `shared/invitation.models.go`, which both domains' handlers
 * decode into, so a change on either side has one place to land here.
 */

/**
 * One invitee, identified by email address, npub, or account ID (as a string).
 * `name` seeds the resolved account's name and display name, and is ignored
 * when that account already has either.
 */
export interface InvitationContact {
    identifier: string;
    name?: string;
}

/**
 * A single input - an email address, an npub, or an account ID - that could not
 * be invited, together with a human-readable reason.
 */
export interface InvitationFailure {
    identifier: string;
    reason: string;
}

/** The backend rejects a batch larger than this with a 400. */
export const MAX_INVITATION_CONTACTS = 200;

export interface IssuedTicket {
    ticketTypeId: number;
    quantity: number;
}

// Sent event invitations (SAT-6231): GET /secure/events/{id}/invitations and
// GET /secure/events/{id}/invitations/{invitationId}, event admins only.

/** Invite form an invitation was sent from. */
export type InvitationSource = "emails" | "npubs" | "contacts" | "csv";

/** A ticket type issued with an invitation, as named when it was sent. */
export interface InvitationTicket {
    ticketTypeId: number;
    name: string;
    /** Tickets of this type per guest. */
    quantity: number;
}

/** Who an invitation reached. */
export interface InvitationDeliveryCounts {
    /** Guests it was sent to, over any channel. */
    recipients: number;
    /** Guests it was not sent to (already invited, already holding a ticket, banned…). */
    skipped: number;
    /** Emails sent. */
    emails: number;
    /** Emails accepted by the receiving server. */
    emailsDelivered: number;
    /** Emails opened at least once (needs the guest's mail app to load images). */
    emailsOpened: number;
    /** Emails bounced, dropped or failed. */
    emailsNotDelivered: number;
    /** Recipients whose RSVP is accepted now. */
    accepted: number;
}

/** One invitation sent for an event: the email as recipients got it. */
export interface EventInvitationSummary {
    id: number;
    /** Subject recipients got, the default one included. */
    subject: string;
    /** The organizer's own subject; missing when the default was used. */
    customSubject?: string;
    /** Organizer's message, as typed (line breaks kept). */
    message?: string;
    /** Tickets issued to each guest; empty for a plain invitation. */
    tickets: InvitationTicket[];
    source: InvitationSource;
    /** Missing once the sender's account is deleted. */
    sentBy?: PublicAccount;
    sentAt: string;
    counts: InvitationDeliveryCounts;
}

/** Delivery statuses of an invitation channel; "pending" while it is being sent. */
export type InvitationDeliveryStatus = AnnouncementDeliveryStatus | "pending";

/** How an invitation reached a guest over one channel. */
export interface InvitationChannelDelivery extends Omit<AnnouncementChannelDelivery, "status" | "read"> {
    status: InvitationDeliveryStatus;
}

/**
 * One guest an invitation was meant for. A guest it was not sent to has an
 * `email` delivery with status "skipped" and the reason in `statusReason`.
 */
export interface InvitationRecipient {
    account: PublicAccount;
    email?: InvitationChannelDelivery;
    /** Nostr DM, sent to guests with an npub and no verified email. */
    nostrDm?: InvitationChannelDelivery;
    /** Current RSVP status (invited, accepted, rejected…); missing when there is none. */
    rsvpStatus?: string;
}

/** An invitation with its recipients. */
export interface EventInvitationDetail extends EventInvitationSummary {
    recipients: InvitationRecipient[];
}
