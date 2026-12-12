import type { func_GetJwt } from "../sdk.ts";
import { copyURL, handleResponse } from "../helpers/_helper.ts";
import { safeFetch } from "../helpers/safe-fetch.ts";
import type { EventTicketPurchaseResponse } from "./events.ts";
import type { RefundOrderResponse } from "../models/order.ts";
import type {
    AssignGuestAddonsPayload,
    CalendarEventAddonResponse,
    CreateEventAddonPayload,
    CreateProductPayload,
    DoorAddonOrderPayload,
    DoorTicketOrderPayload,
    EventAddonSale,
    Product,
    RefundEventAddonSalePayload,
    UpdateEventAddonPayload,
    UpdateProductPayload,
} from "../models/product.ts";

const request = async <T extends {}>(
    urlArg: URL,
    getJwt: func_GetJwt | undefined,
    method: string,
    path: string,
    body?: unknown,
): Promise<T | Error> => {
    const url = copyURL(urlArg);
    url.pathname = path;
    const headers = new Headers();
    if (body !== undefined) {
        headers.set("Content-Type", "application/json");
    }
    const jwtToken = getJwt?.();
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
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

///////////////////////////////// PRODUCTS /////////////////////////////////

/** Create a product owned by the caller, a calendar they edit, a community they administer or an event they manage. */
export const createProduct = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    payload: CreateProductPayload,
): Promise<Product | Error> => request<Product>(urlArg, getJwt, "POST", `/secure/products`, payload);

/**
 * List one owner's products, newest first: a calendar's (calendarId, calendar editors), a
 * community's (communityId, community admins) or by default the caller's own.
 */
export const getProducts = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    owner: { calendarId?: number; communityId?: number } = {},
): Promise<Product[] | Error> => {
    const url = copyURL(urlArg);
    if (owner.calendarId !== undefined) {
        url.searchParams.set("calendarId", String(owner.calendarId));
    }
    if (owner.communityId !== undefined) {
        url.searchParams.set("communityId", String(owner.communityId));
    }
    return request<Product[]>(url, getJwt, "GET", `/secure/products`);
};

/** Get a product the caller manages. */
export const getProduct = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    productId: number,
): Promise<Product | Error> => request<Product>(urlArg, getJwt, "GET", `/secure/products/${productId}`);

/** Replace a product's name, description and image, optionally widening its owner. */
export const updateProduct = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    productId: number,
    payload: UpdateProductPayload,
): Promise<Product | Error> =>
    request<Product>(urlArg, getJwt, "PUT", `/secure/products/${productId}`, payload);

/** Delete a product. Refused while an event that hasn't ended still sells it. */
export const deleteProduct = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    productId: number,
): Promise<{} | Error> => request<{}>(urlArg, getJwt, "DELETE", `/secure/products/${productId}`);

/////////////////////////////// EVENT ADD-ONS ///////////////////////////////

/**
 * The products an event admin can add to the event: the event's own, their own, the event's
 * official calendar's and that calendar's community's.
 */
export const getEventProducts = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<Product[] | Error> =>
    request<Product[]>(urlArg, getJwt, "GET", `/secure/events/${eventId}/products`);

/**
 * An event's add-ons by rank, with their products and sales counts. Hidden add-ons are only
 * returned to event staff and admins, so the JWT is sent when there is one.
 */
export const getEventAddons = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<CalendarEventAddonResponse[] | Error> =>
    request<CalendarEventAddonResponse[]>(urlArg, getJwt, "GET", `/events/${eventId}/addons`);

/** Sell a product at an event (event admins). */
export const createEventAddon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    payload: CreateEventAddonPayload,
): Promise<CalendarEventAddonResponse | Error> =>
    request<CalendarEventAddonResponse>(urlArg, getJwt, "POST", `/secure/events/${eventId}/addons`, payload);

/** Replace an add-on's price, stock and sale rules (event admins). */
export const updateEventAddon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    addonId: number,
    payload: UpdateEventAddonPayload,
): Promise<CalendarEventAddonResponse | Error> =>
    request<CalendarEventAddonResponse>(
        urlArg,
        getJwt,
        "PUT",
        `/secure/events/${eventId}/addons/${addonId}`,
        payload,
    );

/** Stop selling a product at an event (event admins). Orders that include it keep it. */
export const deleteEventAddon = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    addonId: number,
): Promise<{} | Error> =>
    request<{}>(urlArg, getJwt, "DELETE", `/secure/events/${eventId}/addons/${addonId}`);

/////////////////////////////// ADD-ON SALES ///////////////////////////////

/**
 * The add-on lines of an event's paid and refunded orders, newest first (event staff). With a
 * ticket code, only those bought by that ticket's holder, as at the door scanner.
 */
export const getEventAddonSales = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    ticketCode?: string,
    /** Only this guest's add-on lines */
    accountId?: number,
): Promise<EventAddonSale[] | Error> => {
    const url = copyURL(urlArg);
    if (ticketCode) {
        url.searchParams.set("ticketCode", ticketCode);
    }
    if (accountId !== undefined) {
        url.searchParams.set("accountId", String(accountId));
    }
    return request<EventAddonSale[]>(url, getJwt, "GET", `/secure/events/${eventId}/addon-sales`);
};

/**
 * The add-on lines the caller bought for an event (paid or since refunded), newest first, with
 * units handed over and refunded: what they have to collect at the event.
 */
export const getMyEventAddons = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
): Promise<EventAddonSale[] | Error> =>
    request<EventAddonSale[]>(urlArg, getJwt, "GET", `/secure/events/${eventId}/my-addons`);

/**
 * Set how many units of an add-on line were handed over (event staff). At most the units not
 * refunded; a lower count undoes a hand-over.
 */
/**
 * Cancel the units of an add-on line that are neither handed over nor refunded (event admins),
 * without refunding money. They go back into stock.
 */
export const cancelEventAddonSale = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    orderItemId: number,
): Promise<EventAddonSale | Error> =>
    request<EventAddonSale>(
        urlArg,
        getJwt,
        "POST",
        `/secure/events/${eventId}/addon-sales/${orderItemId}/cancel`,
    );

export const setEventAddonSaleFulfilled = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    orderItemId: number,
    fulfilledQuantity: number,
): Promise<EventAddonSale | Error> =>
    request<EventAddonSale>(
        urlArg,
        getJwt,
        "PUT",
        `/secure/events/${eventId}/addon-sales/${orderItemId}/fulfilled`,
        { fulfilledQuantity },
    );

/**
 * Refund units of an add-on line by Lightning (event admins). Units handed over can't be refunded
 * until the handed-over count is lowered; refunded units go back into stock.
 */
export const refundEventAddonSale = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    orderItemId: number,
    payload: RefundEventAddonSalePayload,
): Promise<RefundOrderResponse | Error> =>
    request<RefundOrderResponse>(
        urlArg,
        getJwt,
        "POST",
        `/secure/events/${eventId}/addon-sales/${orderItemId}/refund`,
        payload,
    );

/**
 * Sell add-ons at the door to the holder of a scanned ticket (event staff). An offline sale is
 * returned paid, with its add-ons handed over; otherwise the response carries the Lightning
 * invoice or Stripe details to pay on the staff device, and the add-ons are handed over once the
 * order is paid (poll its status with `paymentId`).
 */
export const createDoorAddonOrder = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    payload: DoorAddonOrderPayload,
): Promise<EventTicketPurchaseResponse | Error> =>
    request<EventTicketPurchaseResponse>(
        urlArg,
        getJwt,
        "POST",
        `/secure/events/${eventId}/door/addon-orders`,
        payload,
    );

/**
 * Sell tickets, with add-ons or not, to a guest (event staff, "Sell Tickets"): the order is the
 * guest's, not the staff member's. An offline or free sale is returned paid; otherwise the response
 * carries the Lightning invoice or Stripe details to pay on the staff device (poll its status with
 * `paymentId`). 409 when a new guest's email is already on the guest list, or the guest already has
 * a ticket on an event that allows one.
 */
export const createDoorTicketOrder = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    eventId: number,
    payload: DoorTicketOrderPayload,
): Promise<EventTicketPurchaseResponse | Error> =>
    request<EventTicketPurchaseResponse>(
        urlArg,
        getJwt,
        "POST",
        `/secure/events/${eventId}/door/orders`,
        payload,
    );

/**
 * Give the guest of an RSVP add-ons for free (event admins), as `addTicketToRsvp` gives tickets:
 * hidden add-ons included, within stock and per-ticket limits. The guest needs a ticket for the
 * event. The order is returned paid; its add-ons are handed over later.
 */
export const assignGuestAddons = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    rsvpId: number,
    payload: AssignGuestAddonsPayload,
): Promise<EventTicketPurchaseResponse | Error> =>
    request<EventTicketPurchaseResponse>(urlArg, getJwt, "POST", `/secure/rsvps/${rsvpId}/addons`, payload);
