import type { func_GetJwt } from "../../sdk.ts";
import { copyURL, handleResponse } from "../../helpers/_helper.ts";
import { safeFetch } from "../../helpers/safe-fetch.ts";

// --- Enums ---

export type TransactionStatus =
    | "pending"
    | "completed"
    | "failed"
    | "cancelled";
export type TransactionType = "send" | "receive";
export type WalletFilter = "all" | "send" | "receive";

// --- Shared Interfaces ---

export interface Recipient {
    accountId: number;
    username: string;
    displayName: string;
    picture: string;
    npub: string;
    lightningAddress: string;
    identifier: string;
}

export interface LightningAddressInfo {
    minSendableSat: number;
    maxSendableSat: number;
    amountValid: boolean;
}

// --- Response Interfaces ---

export interface GetWalletResponse {
    id: number;
    accountId: number;
    balance: number; // SATS
    balanceUsd: number;
    lightningAddress: string;
    currency: string;
    createdAt: string;
}

export interface ReceiveInvoiceResponse {
    transactionId: number;
    invoice: string;
    lightningAddress: string;
    paymentHash: string;
    amount: number;
    expiresAt: string;
    memo: string;
}

export interface SendPaymentResponse {
    transactionId: number;
    status: TransactionStatus;
    amount: number;
    fee: number;
    total: number;
    recipient: Recipient;
    paymentHash: string;
    message: string;
}

export interface LightningAddressCheckResponse {
    /** False when the address can't be paid; `reason` then says why, for the user. */
    valid: boolean;
    reason?: string;
    /** Normalised (lowercase) address. */
    address?: string;
    minSendableSat?: number;
    maxSendableSat?: number;
    /** The wallet accepts NIP-57 zaps (publishes zap receipts). */
    allowsZaps?: boolean;
}

export interface FeeEstimateResponse {
    fee: number;
    amount: number;
    total: number;
    destination: string;
    recipient: Recipient;
    lightningAddressInfo?: LightningAddressInfo;
}

/**
 * What a wallet history row is. Event and community histories interleave wallet
 * ledger rows ("wallet") with entries from other tables, whose `id` belongs to
 * that table: ticket orders ("ticket", event wallets), membership payments
 * ("membership", community wallets), withdrawals and refunds. Pass the source
 * to the details call so the backend looks the id up in the right table.
 */
export type TransactionSource = "wallet" | "ticket" | "membership" | "withdrawal" | "refund";

/** One ticket-type or add-on line within a ticket purchase. */
export interface TicketPurchaseItem {
    /** 0 on an add-on line */
    ticketTypeId: number;
    /** Empty on an add-on line */
    ticketTypeName: string;
    /** Set on an add-on line */
    productId?: number;
    calendarEventAddonId?: number;
    productName?: string;
    quantity: number;
    priceEach: number; // SATS
}

/**
 * Ticket-purchase info attached to event-wallet transactions whose `source` is
 * `"ticket"`. For those rows the transaction `id` is the ticket ORDER id, not a
 * wallet transaction id — fetch details via getEventTransactionDetails with
 * `isPurchase: true` or the backend will look up the wrong table.
 */
export interface TicketPurchaseSummary {
    orderId: number;
    orderCode: string;
    /** Tickets only, not add-on units */
    totalQuantity: number;
    items: TicketPurchaseItem[];
}

export interface Transaction {
    id: number;
    type: TransactionType;
    fromAmount: number;
    fromCurrency: string;
    toAmount: number;
    toCurrency: string;
    fee: number;
    feeCurrency: string;
    fromAmountUsd: number;
    toAmountUsd: number;
    recipient: Recipient | null;
    sender: Recipient | null;
    memo: string;
    status: TransactionStatus;
    timestamp: string;
    // Event and community wallet histories only (see TransactionSource). Absent
    // on the personal wallet's rows.
    source?: TransactionSource;
    ticket?: TicketPurchaseSummary | null;
}

export interface TransactionDetails extends Transaction {
    feeUsd: number;
    exchangeRate: number;
    exchangeRateUsd: number;
    lightningInvoice: string;
    paymentHash: string;
    preimage: string;
    providerName: string;
    createdAt: string;
    completedAt: string | null;
    failedAt: string | null;
}

export interface TransactionHistoryResponse {
    transactions: Transaction[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    stats: {
        totalSent: number;
        totalReceived: number;
        sendCount: number;
        receiveCount: number;
        pendingCount: number;
    };
}

export interface DecodeInvoiceResponse {
    invoice: string;
    paymentHash: string;
    amountSats: number;
    amountMsat: number;
    description: string;
    expiry: number;
    timestamp: number;
    expiresAt: string;
    payee: string;
}

export interface ExchangeRateResponse {
    btcToUsd: number;
    satsToUsd: number;
}

// --- API Implementation ---

const getHeaders = (getJwt: func_GetJwt) => {
    const jwtToken = getJwt();
    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    if (jwtToken) {
        headers.set("Authorization", `Bearer ${jwtToken}`);
    }
    return headers;
};

export const getWallet =
    (urlArg: URL, getJwt: func_GetJwt) => async (): Promise<GetWalletResponse | null | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/wallet`;
        const response = await safeFetch(url, {
            method: "GET",
            headers: getHeaders(getJwt),
        });
        return response instanceof Error ? response : handleResponse<GetWalletResponse>(response);
    };

export const createReceiveInvoice = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    amount: number,
    memo?: string,
): Promise<ReceiveInvoiceResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/wallet/receive`;
    const response = await safeFetch(url, {
        method: "POST",
        headers: getHeaders(getJwt),
        body: JSON.stringify({ amount, memo }),
    });
    return response instanceof Error ? response : handleResponse<ReceiveInvoiceResponse>(response);
};

export const sendPayment = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    destination: string,
    amount: number,
    memo?: string,
): Promise<SendPaymentResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/wallet/send`;
    const response = await safeFetch(url, {
        method: "POST",
        headers: getHeaders(getJwt),
        body: JSON.stringify({ destination, amount, memo }),
    });
    return response instanceof Error ? response : handleResponse<SendPaymentResponse>(response);
};

export const estimatePaymentFee = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    destination: string,
    amount: number,
): Promise<FeeEstimateResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/wallet/send/estimate-fee`;
    const response = await safeFetch(url, {
        method: "POST",
        headers: getHeaders(getJwt),
        body: JSON.stringify({ destination, amount }),
    });
    return response instanceof Error ? response : handleResponse<FeeEstimateResponse>(response);
};

/**
 * Looks a Lightning address up the way a paying wallet would (no invoice is
 * requested) and says whether it can be paid and zapped. A failed lookup is
 * `{ valid: false, reason }`, not an Error.
 */
export const checkLightningAddress = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    address: string,
): Promise<LightningAddressCheckResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/wallet/lightning-address/check`;
    url.searchParams.set("address", address);
    const response = await safeFetch(url, {
        method: "GET",
        headers: getHeaders(getJwt),
    });
    return response instanceof Error ? response : handleResponse<LightningAddressCheckResponse>(response);
};

export const getTransactionHistory = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    page = 1,
    limit = 20,
    filter: WalletFilter = "all",
): Promise<TransactionHistoryResponse | null | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/wallet/transactions`;
    url.searchParams.set("page", page.toString());
    url.searchParams.set("limit", limit.toString());
    url.searchParams.set("filter", filter);
    const response = await safeFetch(url, {
        method: "GET",
        headers: getHeaders(getJwt),
    });
    return response instanceof Error ? response : handleResponse<TransactionHistoryResponse>(response);
};

export const getTransactionDetails =
    (urlArg: URL, getJwt: func_GetJwt) => async (id: number): Promise<TransactionDetails | null | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/wallet/transactions/${id}`;
        const response = await safeFetch(url, {
            method: "GET",
            headers: getHeaders(getJwt),
        });
        return response instanceof Error ? response : handleResponse<TransactionDetails>(response);
    };

export const decodeInvoice =
    (urlArg: URL, getJwt: func_GetJwt) =>
    async (invoice: string): Promise<DecodeInvoiceResponse | null | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/wallet/decode`;
        const response = await safeFetch(url, {
            method: "POST",
            headers: getHeaders(getJwt),
            body: JSON.stringify({ invoice }),
        });
        return response instanceof Error ? response : handleResponse<DecodeInvoiceResponse>(response);
    };

export const getWalletExchangeRate =
    (urlArg: URL, getJwt: func_GetJwt) => async (): Promise<ExchangeRateResponse | null | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/wallet/rate`;
        const response = await safeFetch(url, {
            method: "GET",
            headers: getHeaders(getJwt),
        });
        return response instanceof Error ? response : handleResponse<ExchangeRateResponse>(response);
    };

// --- Contacts ---

/**
 * The Satlantis account a contact is linked to. Field casing mirrors the backend JSON exactly — note
 * `display_name` is snake_case while `npub` / `pubKey` are camelCase.
 */
export interface ContactAccount {
    id: number;
    username: string;
    display_name: string;
    name: string;
    nip05: string;
    picture: string;
    npub: string;
    pubKey: string;
}

/** A person saved to the address book: an account, a Lightning address, or both. */
export interface ContactDTO {
    id: number;
    name: string;
    /** Where to pay the contact now. Missing when it can't be paid. */
    lightningAddress?: string;
    /** The contact's account, when it has one. */
    contactAccountId?: number;
    /** Mini profile of that account. */
    contactAccount?: ContactAccount;
    metadata?: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
}

/** `lightningAddress` or `contactAccountId` is required. */
export interface ContactPayload {
    name: string;
    lightningAddress?: string;
    /** Ignored on update. */
    contactAccountId?: number;
    /** An `npub` in it links the contact to that account. */
    metadata?: Record<string, unknown>;
}

/** All the user's contacts, including those that can't be paid. */
export const getContacts = (urlArg: URL, getJwt: func_GetJwt) => async (): Promise<ContactDTO[] | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/contacts`;
    const response = await safeFetch(url, {
        method: "GET",
        headers: getHeaders(getJwt),
    });
    return response instanceof Error ? response : handleResponse<ContactDTO[]>(response);
};

/** A 409 means this person, or this address, is already a contact. */
export const createContact = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    payload: ContactPayload,
): Promise<ContactDTO | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/contacts`;
    const response = await safeFetch(url, {
        method: "POST",
        headers: getHeaders(getJwt),
        body: JSON.stringify(payload),
    });
    return response instanceof Error ? response : handleResponse<ContactDTO>(response);
};

export const getContact =
    (urlArg: URL, getJwt: func_GetJwt) => async (id: number): Promise<ContactDTO | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/contacts/${id}`;
        const response = await safeFetch(url, {
            method: "GET",
            headers: getHeaders(getJwt),
        });
        return response instanceof Error ? response : handleResponse<ContactDTO>(response);
    };

export const updateContact = (urlArg: URL, getJwt: func_GetJwt) =>
async (
    id: number,
    payload: ContactPayload,
): Promise<ContactDTO | Error> => {
    const url = copyURL(urlArg);
    url.pathname = `/secure/user/contacts/${id}`;
    const response = await safeFetch(url, {
        method: "PUT",
        headers: getHeaders(getJwt),
        body: JSON.stringify(payload),
    });
    return response instanceof Error ? response : handleResponse<ContactDTO>(response);
};

export const deleteContact =
    (urlArg: URL, getJwt: func_GetJwt) => async (id: number): Promise<{ message: string } | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/contacts/${id}`;
        const response = await safeFetch(url, {
            method: "DELETE",
            headers: getHeaders(getJwt),
        });
        return response instanceof Error ? response : handleResponse<{ message: string }>(response);
    };

/** @deprecated Use ContactAccount. Kept for mobile-app. */
export type LightningContactAccount = ContactAccount;
/** @deprecated Use ContactDTO. Kept for mobile-app. */
export type LightningContactDTO = ContactDTO & { lightningAddress: string };
/** @deprecated Use ContactPayload. Kept for mobile-app. */
export type LightningContactPayload = ContactPayload & { lightningAddress: string };

/** @deprecated Use getContacts. Only the contacts that can be paid. Kept for mobile-app. */
export const getLightningContacts =
    (urlArg: URL, getJwt: func_GetJwt) => async (): Promise<LightningContactDTO[] | Error> => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/wallet/contacts`;
        const response = await safeFetch(url, {
            method: "GET",
            headers: getHeaders(getJwt),
        });
        return response instanceof Error ? response : handleResponse<LightningContactDTO[]>(response);
    };
