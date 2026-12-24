import {
    getTags,
    type NostrEvent,
    NostrKind,
    prepareNostrEvent,
    PublicKey,
    SingleRelayConnection,
    type Tag,
    verifyEvent,
} from "@blowater/nostr-sdk";
import type { Client } from "./sdk.ts";

const Kind_PlaceFollowList = 10016;
const FALLBACK_RELAYS = ["wss://relay.primal.net", "wss://relay.damus.io"];
const NIP65_RELAY_LIST_KIND = 10002 as NostrKind;
const RELAY_READ_TIMEOUT_MS = 5_000;
/** A relay read stops once this many relays returned a copy, our relay among them... */
const READ_MIN_COPIES = 3;
/** ...or once ours and every relay but this many have finished, so the slowest doesn't hold it. */
const READ_RELAYS_NOT_AWAITED = 1;
let replaceableSubCounter = 0;
const followingMutationLocks = new WeakMap<Client, Promise<void>>();
const lastPublishedContactLists = new WeakMap<Client, NostrEvent>();

async function withFollowingMutationLock<T>(
    apiClient: Client,
    operation: () => Promise<T | Error>,
): Promise<T | Error> {
    const previousOperation = followingMutationLocks.get(apiClient) ?? Promise.resolve();
    let releaseCurrentOperation!: () => void;
    const currentOperation = new Promise<void>((resolve) => {
        releaseCurrentOperation = resolve;
    });
    const lock = previousOperation
        .catch(() => undefined)
        .then(() => currentOperation);
    followingMutationLocks.set(apiClient, lock);

    await previousOperation.catch(() => undefined);
    try {
        return await operation();
    } catch (cause) {
        return cause instanceof Error
            ? cause
            : new Error("Unexpected error while updating the following list", {
                cause,
            });
    } finally {
        releaseCurrentOperation();
        if (followingMutationLocks.get(apiClient) === lock) {
            followingMutationLocks.delete(apiClient);
        }
    }
}

export type FollowingChanges = {
    add: PublicKey[];
    remove: PublicKey[];
};

/**
 * Picks the contact list to edit from every copy the relays (and our own cache) returned.
 * Only kind 3 events authored by `authorHex` with a valid signature count; the newest
 * `created_at` wins and a tie goes to the lower event id, as NIP-01 prescribes for replaceable events.
 */
export async function pickNewestContactList(
    events: NostrEvent[],
    authorHex: string,
): Promise<NostrEvent | undefined> {
    const valid: NostrEvent[] = [];
    for (const event of events) {
        if (event.kind !== NostrKind.CONTACTS) continue;
        if (event.pubkey !== authorHex) continue;
        if (!(await verifyEvent(event))) continue;
        valid.push(event);
    }
    return valid.sort((a, b) => {
        if (a.created_at !== b.created_at) return b.created_at - a.created_at;
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })[0];
}

/**
 * Edits the base contact list in place: drops every `p` tag naming a pubkey in `remove`, then appends
 * `["p", hex]` for each pubkey in `add` that is not already followed. Every other tag (petnames, relay
 * hints, malformed `p` tags, non-`p` tags) and the content are carried over untouched.
 */
export function applyFollowingChanges(
    base: NostrEvent | undefined,
    changes: { add: string[]; remove: string[] },
): { tags: Tag[]; content: string; changed: boolean } {
    const remove = new Set(changes.remove.map((hex) => hex.toLowerCase()));
    const tags: Tag[] = [];
    let changed = false;
    for (const tag of base?.tags ?? []) {
        if (tag[0] === "p" && typeof tag[1] === "string" && remove.has(tag[1].toLowerCase())) {
            changed = true;
            continue;
        }
        tags.push(tag);
    }

    const followed = new Set(
        tags.filter((tag) => tag[0] === "p" && typeof tag[1] === "string").map((tag) => tag[1].toLowerCase()),
    );
    for (const hex of changes.add) {
        const pubkey = hex.toLowerCase();
        if (followed.has(pubkey)) continue;
        followed.add(pubkey);
        tags.push(["p", pubkey]);
        changed = true;
    }

    return { tags, content: base?.content ?? "", changed };
}

/**
 * Relays and the backend keep a replaceable event only if it is strictly newer than the stored one,
 * so a second publish in the same second (or over a future-dated base) must move past the base.
 */
export function nextCreatedAt(base: NostrEvent | undefined, nowSec: number) {
    return base ? Math.max(nowSec, base.created_at + 1) : nowSec;
}

/**
 * A stored note's tags (the JSON the api keeps, e.g. `[["a","31923:..."],["e","..."]]`) as Nostr
 * tags. Anything that isn't a list of string lists gives no tags.
 */
export function parseNoteTags(tags: string | null | undefined): [string, ...string[]][] {
    if (!tags) return [];
    try {
        const parsed: unknown = JSON.parse(tags);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((tag): tag is [string, ...string[]] =>
            Array.isArray(tag) && tag.length > 0 && tag.every((v) => typeof v === "string")
        );
    } catch {
        return [];
    }
}

/** The Nostr kind of a time-based calendar event (NIP-52). */
const TIME_BASED_CALENDAR_EVENT_KIND = 31923;

/** The fields of an event's own Nostr calendar event that make up its address. */
export type CalendarEventAddressFields = {
    kind?: number | null;
    pubkey?: string | null;
    dtag?: string | null;
};

/**
 * The tags that point a note (a discussion post or an announcement) at its calendar event:
 * `["a", "<kind>:<host pubkey>:<d tag>"]`, the event's own address (NIP-01, NIP-52).
 *
 * Not the event's stored `atag`: that is the `a` tag inside the event's note, which points at its
 * place (`37515:...`), and most events have none. An event without a pubkey or d tag has no
 * address, so the note gets no tag rather than an empty one.
 */
export function calendarEventAddressTags(event: CalendarEventAddressFields): [string, string][] {
    const pubkey = event.pubkey?.trim();
    const dtag = event.dtag?.trim();
    if (!pubkey || !dtag) return [];
    const kind = event.kind || TIME_BASED_CALENDAR_EVENT_KIND;
    return [["a", `${kind}:${pubkey}:${dtag}`]];
}

/** The Satlantis web app of an api, e.g. https://www.satlantis.io. */
export function webAppOrigin(restApiUrl: URL): string {
    return restApiUrl.host === "api-dev.satlantis.io"
        ? "https://dev.satlantis.io"
        : "https://www.satlantis.io";
}

/**
 * The description, summary and extra tags that link the Nostr version of a calendar event to its
 * page on Satlantis, since other clients can't take registrations. Not for externally managed events.
 *
 * The link also opens the summary because clients like Amethyst show only that on an event's card,
 * and the `alt` tag is what clients that don't know calendar events show. The api removes the link
 * from the description and summary it stores (services/event.nostr.link.go), so the texts must stay
 * the same in both. The `r` tag must come after the event's own: the api reads the join link of an
 * online event from the first one.
 */
export function withSatlantisLink(
    event: { title: string; description: string; summary: string },
    url: string,
) {
    const join = (...parts: string[]) => parts.filter((part) => part).join("\n\n");
    return {
        description: join(
            event.description,
            `*Find this event on Satlantis (${url}). RSVPs must be done there.*`,
        ),
        summary: join(`RSVP on Satlantis: ${url}`, event.summary),
        tags: [["r", url], ["alt", `${event.title}: ${url}`]] as [string, string][],
    };
}

/**
 * Contact list copies for `author` from the fallback relays, the bootstrap relays, and the relays
 * in the author's NIP-65 list. The fallback and bootstrap relays are asked for the contact list
 * right away, alongside the NIP-65 relay list read; the author's own relays are added once that
 * read is done. Both reads stop early by the rule in `ReplaceableEventRead` (ours and every relay
 * but the slowest finished, or `READ_MIN_COPIES` copies including ours), otherwise they wait for every
 * relay, each capped at the read timeout. Unreachable relays are skipped.
 */
export function getContactListsFromRelays(
    author: PublicKey,
    bootstrapRelays: string[],
): Promise<NostrEvent[]> {
    const ownRelays = bootstrapRelays.map(normalizeRelayUrl);
    const known = Array.from(new Set([...FALLBACK_RELAYS.map(normalizeRelayUrl), ...ownRelays]));

    const contactLists = new ReplaceableEventRead(author, NostrKind.CONTACTS, ownRelays);
    contactLists.add(known);

    const relayListRead = new ReplaceableEventRead(author, NIP65_RELAY_LIST_KIND, ownRelays);
    relayListRead.add(known);
    relayListRead.seal();
    relayListRead.result
        .then((relayLists) => {
            const relayList = relayLists.sort((a, b) => b.created_at - a.created_at)[0];
            const authorRelays = (relayList?.tags ?? [])
                .filter((tag) => tag[0] === "r" && tag[1]?.startsWith("wss://"))
                .map((tag) => normalizeRelayUrl(tag[1]));
            contactLists.add(authorRelays);
        })
        .finally(() => contactLists.seal());

    return contactLists.result;
}

function normalizeRelayUrl(url: string) {
    return url.trim().replace(/\/+$/, "");
}

/**
 * Reads the newest `kind` event by `pubkey` from relays added over time (`add`), all at once.
 * `result` resolves with the copies found as soon as either:
 * - `minCopies` relays have returned a copy, one of them in `ownRelays`; or
 * - once `seal` says no more relays will be added, every relay in `ownRelays` and every relay but
 *   `relaysNotAwaited` has finished (answered, failed or timed out), so the slowest relay doesn't
 *   hold the caller unless it is ours.
 * Otherwise it waits for every relay, each capped at `timeoutMs`. Copies from relays that answer
 * later are dropped, and relays added after that aren't read.
 */
export class ReplaceableEventRead {
    readonly result: Promise<NostrEvent[]>;
    private readonly own: Set<string>;
    private readonly started = new Set<string>();
    private readonly events: NostrEvent[] = [];
    private pending = 0;
    private ownCopy = false;
    private ownPending: number;
    private sealed = false;
    private done = false;
    private resolveResult!: (events: NostrEvent[]) => void;

    constructor(
        private readonly pubkey: PublicKey,
        private readonly kind: NostrKind,
        ownRelays: string[],
        private readonly minCopies: number = READ_MIN_COPIES,
        private readonly relaysNotAwaited: number = READ_RELAYS_NOT_AWAITED,
        private readonly timeoutMs: number = RELAY_READ_TIMEOUT_MS,
    ) {
        this.own = new Set(ownRelays);
        this.ownPending = this.own.size;
        this.result = new Promise((resolve) => {
            this.resolveResult = resolve;
        });
        this.add(ownRelays);
    }

    add(relayUrls: string[]) {
        for (const url of relayUrls) {
            if (this.done || this.started.has(url)) continue;
            this.started.add(url);
            this.pending++;
            getContactList(url, this.pubkey, this.kind, this.timeoutMs)
                .catch((cause) => cause instanceof Error ? cause : new Error(String(cause)))
                .then((result) => this.settle(url, result));
        }
    }

    seal() {
        this.sealed = true;
        this.check();
    }

    private settle(url: string, result: NostrEvent | Error | undefined) {
        if (this.done) return;
        this.pending--;
        if (this.own.has(url)) this.ownPending--;
        if (result && !(result instanceof Error)) {
            this.events.push(result);
            if (this.own.has(url)) this.ownCopy = true;
        }
        this.check();
    }

    private check() {
        if (this.done) return;
        const enoughCopies = this.ownCopy && this.events.length >= this.minCopies;
        const allButSlowest = this.sealed && this.ownPending === 0 &&
            this.pending <= this.relaysNotAwaited;
        if (enoughCopies || allButSlowest) {
            this.done = true;
            this.resolveResult([...this.events]);
        }
    }
}

/**
 * Applies `changes` to the signer's newest contact list in one read and one publish.
 *
 * The backend fans the event out to relays asynchronously, so relays may not have our previous
 * publish yet; the last event this client published is therefore always a base candidate too.
 */
export async function updateFollowings(
    apiClient: Client,
    changes: FollowingChanges,
    loadContactLists: (author: PublicKey) => Promise<NostrEvent[]>,
): Promise<true | Error> {
    return withFollowingMutationLock(apiClient, async () => {
        const signer = await apiClient.getNostrSigner();
        if (signer instanceof Error) {
            return signer;
        }

        const candidates = await loadContactLists(signer.publicKey);
        const lastPublished = lastPublishedContactLists.get(apiClient);
        if (lastPublished) candidates.push(lastPublished);
        const base = await pickNewestContactList(candidates, signer.publicKey.hex);
        if (!base) {
            const account = await apiClient.getAccount({
                npub: signer.publicKey.bech32(),
            });
            if (account instanceof Error) {
                return new Error(
                    "Could not verify the account before updating the following list",
                    { cause: account },
                );
            }
            if ((account.followingCount ?? 0) > 0) {
                return new Error("Relays returned no kind 3 for an account with existing follows");
            }
        }

        const { tags, content, changed } = applyFollowingChanges(base, {
            add: changes.add.map((pubkey) => pubkey.hex),
            remove: changes.remove.map((pubkey) => pubkey.hex),
        });
        if (!changed) {
            return true;
        }

        const event = await prepareNostrEvent(signer, {
            kind: NostrKind.CONTACTS,
            content,
            tags,
            created_at: nextCreatedAt(base, Math.floor(Date.now() / 1000)),
        });
        if (event instanceof Error) {
            return event;
        }

        // @ts-ignore: use private
        const result = await apiClient.updateAccountFollowingList({ event });
        if (result instanceof Error) {
            return result;
        }
        if (!result) {
            return new Error("The server did not accept the following list update");
        }
        lastPublishedContactLists.set(apiClient, event);
        return true;
    });
}

function replaceableSubId(pubkey: PublicKey, kind: NostrKind) {
    replaceableSubCounter = (replaceableSubCounter + 1) % 46_656;
    return `rp:${kind}:${pubkey.hex.slice(0, 8)}:${replaceableSubCounter.toString(36)}`;
}

async function getReplaceableEvent(
    relay: SingleRelayConnection,
    pubkey: PublicKey,
    kind: NostrKind,
): Promise<NostrEvent | Error | undefined> {
    const subID = replaceableSubId(pubkey, kind);
    const events = await relay.newSub(subID, {
        authors: [pubkey.hex],
        kinds: [kind],
        limit: 1,
    });
    if (events instanceof Error) {
        return events;
    }

    let result: Error | undefined;
    let latestEvent: NostrEvent | undefined;
    for await (const msg of events.chan) {
        if (msg.type == "EVENT") {
            if (!latestEvent || msg.event.created_at > latestEvent.created_at) {
                latestEvent = msg.event;
            }
            continue;
        }
        if (msg.type == "NOTICE") {
            result = new Error(msg.note);
            break;
        }
        if (msg.type == "EOSE") {
            break;
        }
    }

    const err = await relay.closeSub(subID);
    if (err instanceof Error && result == undefined) {
        return err;
    }
    return result || latestEvent;
}

export class RelayReadTimeout extends Error {
    constructor(url: string, timeoutMs: number) {
        super(`${url} did not answer within ${timeoutMs}ms`);
        this.name = RelayReadTimeout.name;
    }
}

/**
 * Reads the newest `kind` event by `pubKey` from one relay. Resolves to an `Error` instead of waiting
 * forever when the relay does not finish answering within `timeoutMs`: the SDK keeps reconnecting to
 * a relay that refuses the connection and never errors the subscription.
 */
export async function getContactList(
    satlantis_relay: string,
    pubKey: string | PublicKey,
    kind: NostrKind = NostrKind.CONTACTS,
    timeoutMs: number = RELAY_READ_TIMEOUT_MS,
) {
    let pub: PublicKey;
    if (typeof pubKey == "string") {
        const _pubKey = PublicKey.FromString(pubKey);
        if (_pubKey instanceof Error) {
            return _pubKey;
        }
        pub = _pubKey;
    } else {
        pub = pubKey;
    }
    const relay = SingleRelayConnection.New(satlantis_relay, { log: false });
    if (relay instanceof Error) {
        return relay;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<RelayReadTimeout>((resolve) => {
        timer = setTimeout(() => resolve(new RelayReadTimeout(satlantis_relay, timeoutMs)), timeoutMs);
    });
    const event = await Promise.race([getReplaceableEvent(relay, pub, kind), timedOut]);
    clearTimeout(timer);

    if (event instanceof RelayReadTimeout) {
        // Closing stops the SDK's reconnect loop. Not awaited: closing a socket that never opened
        // can itself wait on the network.
        relay.close().catch(() => undefined);
        return event;
    }
    await relay.close();
    return event;
}

export async function followPubkeys(
    satlantis_relay_url: string,
    toFollow: PublicKey[],
    apiClient: Client,
) {
    return updateFollowings(
        apiClient,
        { add: toFollow, remove: [] },
        (author) => getContactListsFromRelays(author, [satlantis_relay_url]),
    );
}

export async function unfollowPubkeys(
    satlantis_relay_url: string,
    toUnfollow: PublicKey[],
    apiClient: Client,
) {
    return updateFollowings(
        apiClient,
        { add: [], remove: toUnfollow },
        (author) => getContactListsFromRelays(author, [satlantis_relay_url]),
    );
}

export async function isUserAFollowingUserB(
    satlantis_relay_url: string,
    a: string,
    b: string,
) {
    const event = await getContactList(satlantis_relay_url, a);
    if (event instanceof Error) {
        return event;
    }
    if (event == undefined) {
        return false;
    }
    const tags = getTags(event);
    for (const pubkey of tags.p) {
        if (pubkey == b) {
            return true;
        }
    }
    return false;
}

export async function getPlaceFollowList(
    satlantis_relay_url: string,
    pubKey: string,
) {
    const relay = SingleRelayConnection.New(satlantis_relay_url, { log: false });
    if (relay instanceof Error) {
        return relay;
    }
    const pubkey = PublicKey.FromString(pubKey);
    if (pubkey instanceof Error) {
        await relay.close();
        return pubkey;
    }
    const event = await getReplaceableEvent(
        relay,
        pubkey,
        Kind_PlaceFollowList as NostrKind,
    );
    await relay.close();
    return event;
}

export const getInterestsOf = async (
    relay: SingleRelayConnection,
    pubkey: PublicKey,
) => {
    const event = await getReplaceableEvent(relay, pubkey, NostrKind.Interests);
    if (event instanceof Error) {
        return event;
    }
    return {
        event,
        interests: event ? getTags(event).t : [],
    };
};

export const getFollowingPubkeys = async (
    pubkey: PublicKey,
    relay: SingleRelayConnection,
) => {
    const followEvent = await get_kind3_ContactList(relay, pubkey);
    if (followEvent instanceof Error) {
        return followEvent;
    }
    if (followEvent == undefined) {
        return new Set<string>();
    }
    return new Set(getTags(followEvent).p);
};

/**
 * also know as nostr following list
 */
async function get_kind3_ContactList(
    relay: SingleRelayConnection,
    pubKey: string | PublicKey,
) {
    let pub: PublicKey;
    if (typeof pubKey == "string") {
        const _pubKey = PublicKey.FromString(pubKey);
        if (_pubKey instanceof Error) {
            return _pubKey;
        }
        pub = _pubKey;
    } else {
        pub = pubKey;
    }
    return await getReplaceableEvent(relay, pub, NostrKind.CONTACTS);
}
