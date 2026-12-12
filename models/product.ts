import type { OfflinePaymentMethod, OrderStatus } from "./order.ts";
import type { OrderCurrency } from "./ticketing.ts";

/**
 * Who owns a product: an account, a calendar, a community or one event. An event's products are
 * managed by its admins and sold only at that event.
 */
export type ProductScope = "account" | "calendar" | "community" | "event";

/**
 * Something sold alongside tickets (merchandise, raffle tickets, experiences...), created once
 * and sold at events as add-ons. Exactly the owner id matching `scope` is set.
 */
export interface Product {
    id: number;
    scope: ProductScope;
    accountId?: number;
    calendarId?: number;
    communityId?: number;
    calendarEventId?: number;
    name: string;
    description?: string;
    image?: string;
    createdAt: string;
    updatedAt: string;
}

/** POST /secure/products */
export interface CreateProductPayload {
    scope: ProductScope;
    /** Required for scope "calendar"; the caller must be able to edit the calendar. */
    calendarId?: number;
    /** Required for scope "community"; the caller must be a community admin. */
    communityId?: number;
    /** Required for scope "event"; the caller must be an event admin. */
    calendarEventId?: number;
    name: string;
    description?: string | null;
    /** Image URL */
    image?: string | null;
}

/**
 * PUT /secure/products/{productId}: replaces name, description and image (omitted ones are
 * cleared). `scope` optionally widens the owner (event → account → calendar → community), with its
 * calendarId or communityId; the caller must manage both the current and the new owner. An event
 * product widened to "account" becomes the caller's own.
 */
export interface UpdateProductPayload {
    scope?: ProductScope;
    calendarId?: number;
    communityId?: number;
    name: string;
    description?: string | null;
    image?: string | null;
}

/** A product sold at one event, with this event's price, stock and sale rules. */
export interface CalendarEventAddon {
    id: number;
    calendarEventId: number;
    productId: number;
    product?: Product;
    /**
     * BTC or the event's fiat currency. The add-on is paid like the ticket it's bought with, in
     * that ticket's currencies, converted at the spot rate when needed.
     */
    priceCurrency: `${OrderCurrency}`;
    /** Sats for BTC, minor units (cents) for fiat */
    priceAmount: number;
    /** Units available at this event; null = unlimited */
    stock: number | null;
    /** Units per ticket the buyer has for the event, earlier orders included; null = no limit */
    maxPerTicket: number | null;
    isHidden: boolean;
    rank: number;
    /** Ticket types the add-on is offered with; empty or missing = any ticket */
    ticketTypeIds?: number[] | null;
    /** Handed over automatically when the buyer's ticket is checked in */
    handOverAtCheckIn: boolean;
    createdAt: string;
    updatedAt: string;
}

/** An add-on as GET /events/{id}/addons and the add-on mutations return it. */
export interface CalendarEventAddonResponse extends CalendarEventAddon {
    /** Units in paid and pending orders, less refunds */
    soldQuantity: number;
    /** Of soldQuantity, the units in pending orders still awaiting payment (held, not yet paid) */
    pendingQuantity: number;
    /** stock minus soldQuantity (never below 0); null when stock is unlimited */
    remainingStock: number | null;
    isSoldOut: boolean;
    /** For a fiat price sold in BTC: the price in sats at the spot rate */
    priceSats: number | null;
    /** For a BTC price, when the event's tickets sell in fiat: the price in fiatCurrency minor units at the spot rate */
    priceFiat: number | null;
    fiatCurrency: `${OrderCurrency}` | null;
}

/**
 * An add-on line of an event order or coupon preview. Add-ons need a ticket for the event: in the
 * same order, one the buyer holds, or the one whose code is sent as `ticketCode`.
 */
export interface AddonOrder {
    calendarEventAddonId: number;
    quantity: number;
    /**
     * Defaults to the order's payment currency; all lines of an order must use the same one, and
     * it must be one the buyer's ticket is sold in
     */
    paymentCurrency?: `${OrderCurrency}`;
}

/** POST /secure/events/{id}/addons */
export interface CreateEventAddonPayload {
    /** An existing product to sell. Give either productId or product. */
    productId?: number;
    /**
     * A new product to create and sell in the same request. It is only created if the add-on is
     * (e.g. within the plan's add-on limit), so a refused add-on leaves no product behind.
     */
    product?: CreateProductPayload;
    priceCurrency: `${OrderCurrency}`;
    priceAmount: number;
    stock?: number | null;
    /** Units per ticket the buyer has for the event, earlier orders included */
    maxPerTicket?: number | null;
    isHidden?: boolean;
    /**
     * Mark the buyer's units handed over when their ticket is checked in (a welcome drink, a
     * wristband). Defaults to false; omitted on update keeps the current value.
     */
    handOverAtCheckIn?: boolean;
    /** 0-based position among the event's add-ons; defaults to last */
    rank?: number;
    ticketTypeIds?: number[] | null;
}

/**
 * PUT /secure/events/{id}/addons/{addonId}: replaces the add-on. Omitted stock, maxPerTicket
 * and ticketTypeIds are cleared; omitted isHidden and rank are kept. Stock can't go
 * below the units already sold. The product can't be changed.
 */
export type UpdateEventAddonPayload = Omit<CreateEventAddonPayload, "productId" | "product">;

/** An add-on line of an event's paid (or since refunded) order, with units handed over and refunded. */
export interface EventAddonSale {
    orderItemId: number;
    orderId: number;
    orderCode: string;
    orderStatus: `${OrderStatus}`;
    accountId: number;
    accountName: string;
    accountDisplayName: string;
    calendarEventAddonId: number;
    productId: number;
    productName: string;
    quantity: number;
    fulfilledQuantity: number;
    /** Units in refunds that haven't failed */
    refundedQuantity: number;
    /** Units cancelled by the organizer without a refund (counted in refundedQuantity too) */
    cancelledQuantity: number;
    /** The order's payment: lightning, onchain, stripe or offline; "" when there is none (free) */
    paymentMethod: string;
    /** Sats for BTC, minor units for fiat */
    priceEach: number;
    currency: `${OrderCurrency}`;
    fulfilledAt?: string;
    orderedAt: string;
}

/** POST /secure/events/{id}/addon-sales/{orderItemId}/refund (Lightning-paid orders only) */
export interface RefundEventAddonSalePayload {
    /** Units to refund: at most those neither refunded nor handed over */
    quantity: number;
    /** Sats; defaults to quantity × the line's priceEach */
    amount?: number;
    reason?: string;
    /** Pay the refund to this address instead of the buyer's Satlantis wallet */
    lightningAddress?: string;
}

/** POST /secure/rsvps/{id}/addons (event admins): add-ons given to the guest for free. */
export interface AssignGuestAddonsPayload {
    addonOrders: AddonOrder[];
}

/**
 * POST /secure/events/{id}/door/addon-orders (event staff): an add-on sale at the door, made for
 * the holder of the scanned ticket. Hidden add-ons can be sold.
 */
export interface DoorAddonOrderPayload {
    /** Code of the scanned ticket */
    ticketCode: string;
    addonOrders: AddonOrder[];
    /**
     * "offline": recorded paid at once (no platform fee). Otherwise paid like a checkout on the
     * staff device: "lightning" (default) or "onchain" for BTC, card for fiat.
     */
    paymentMethod?: "lightning" | "onchain" | "offline";
    /** How an offline sale was paid; defaults to cash */
    offlinePaymentMethod?: `${OfflinePaymentMethod}`;
    /**
     * Leave the add-ons to hand over at check-in or by staff (a sale made ahead of the event);
     * by default they're marked handed over once the order is paid
     */
    handOverLater?: boolean;
}

/**
 * POST /secure/events/{id}/door/orders (event staff, "Sell Tickets"): tickets, with add-ons or not,
 * sold to a guest. The order is the guest's: one on the event's guest list (`accountId`) or a new
 * one (`email` and `name`). They're let in without approval, the waitlist or registration questions.
 */
export type DoorTicketOrderPayload =
    & ({ accountId: number; email?: never; name?: never; phone?: never } | {
        accountId?: never;
        /** Refused with 409 when this email is already on the guest list: sell to that guest instead */
        email: string;
        name: string;
        phone?: string;
    })
    & {
        ticketTypeOrders: Array<{
            ticketTypeId: number;
            quantity: number;
            /** One the ticket type sells (e.g. "BTC"); omit for its default */
            paymentCurrency?: `${OrderCurrency}`;
            /** For "pay what you want" ticket types, per unit, in the ticket's pricing currency */
            payWhatYouWantAmount?: number;
        }>;
        /** Hidden add-ons can be sold too; they're handed over later, at check-in or by staff */
        addonOrders?: AddonOrder[];
        couponCode?: string;
        /**
         * "offline": recorded paid at once (no platform fee). Otherwise paid like a checkout on the
         * staff device: "lightning" (default) or "onchain" for BTC, card for fiat.
         */
        paymentMethod?: "lightning" | "onchain" | "offline";
        /** How an offline sale was paid; defaults to cash */
        offlinePaymentMethod?: `${OfflinePaymentMethod}`;
    };
