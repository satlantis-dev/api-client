import type { NostrEvent, NostrKind, UnsignedNostrEvent } from "@blowater/nostr-sdk";
import { ApiError, copyURL, handleResponse } from "../helpers/_helper.ts";
import { safeFetch } from "../helpers/safe-fetch.ts";
import type { func_GetJwt } from "../sdk.ts";

export const signEvent =
    (urlArg: URL, getJwt: func_GetJwt) => async <K extends NostrKind>(args: UnsignedNostrEvent<K>) => {
        const url = copyURL(urlArg);
        url.pathname = `/secure/user/sign-event`;
        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify(args),
            headers: new Headers({
                "Authorization": `Bearer ${getJwt()}`,
            }),
        });
        if (response instanceof Error) {
            return response;
        }
        const res = await handleResponse<NostrEvent<K>>(response);
        if (res instanceof ApiError) {
            if (res.status == 401) {
                return {
                    type: 401 as const,
                    data: res.message,
                };
            }
        }
        if (res instanceof Error) {
            return res;
        }
        return {
            type: true as true,
            data: res,
        };
    };

export const nip04Encrypt =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { pubKey: string; plaintext: string }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/nip04Encrypt`;
        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify(args),
            headers: new Headers({
                "Authorization": `Bearer ${jwtToken}`,
            }),
        });
        if (response instanceof Error) {
            return response;
        }
        const res = await handleResponse<string>(response);
        if (res instanceof Error) {
            return res;
        }
        return res;
    };

/** NIP-44 encrypts with the private key the api holds; fails for accounts that sign with their own. */
export const nip44Encrypt =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { pubKey: string; plaintext: string }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/nip44Encrypt`;
        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify(args),
            headers: new Headers({
                "Authorization": `Bearer ${jwtToken}`,
            }),
        });
        if (response instanceof Error) {
            return response;
        }
        return handleResponse<string>(response);
    };

/** The most messages `nostrDecrypt` takes in one call. */
export const NOSTR_DECRYPT_MAX_ITEMS = 100;

export type NostrDecryptItem = {
    /** The other side's public key (hex). */
    pubKey: string;
    /** A NIP-44 payload, or a NIP-04 message (`<base64>?iv=<base64>`). */
    ciphertext: string;
};

/** `error` is set when that one message couldn't be read. */
export type NostrDecryptResult = { plaintext: string; error?: string };

/**
 * Decrypts messages with the private key the api holds. Results are in the order of the items;
 * fails for accounts that sign with their own key.
 */
export const nostrDecrypt =
    (urlArg: URL, getJwt: func_GetJwt) => async (args: { items: NostrDecryptItem[] }) => {
        const jwtToken = getJwt();
        if (jwtToken == "") {
            return new Error("jwt token is empty");
        }
        const url = copyURL(urlArg);
        url.pathname = `/secure/nostrDecrypt`;
        const response = await safeFetch(url, {
            method: "POST",
            body: JSON.stringify(args),
            headers: new Headers({
                "Authorization": `Bearer ${jwtToken}`,
            }),
        });
        if (response instanceof Error) {
            return response;
        }
        const res = await handleResponse<{ results: NostrDecryptResult[] }>(response);
        if (res instanceof Error) {
            return res;
        }
        return res.results;
    };
