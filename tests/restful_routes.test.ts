import { assertEquals } from "@std/assert";
import { checkUsernameAvailabilityInSatlantis, getAccount, getAccountById } from "../api/account.ts";
import { addressLookup, getCoordinatesByAddress, getCoordinatesByGoogleId } from "../api/address.ts";
import { getTimezoneInfo } from "../api/base.ts";
import { getLocation, getLocationByGoogleId } from "../api/location.ts";
import { signEvent } from "../api/nostr_event.ts";
import { getPlaceById, getPlaceByOsmRef } from "../api/place.ts";
import { reportContent } from "../api/secure/account.ts";
import { getNotifications } from "../api/secure/notification.ts";

Deno.test("calls that used the legacy camelCase routes use the RESTful ones", async () => {
    const original = globalThis.fetch;
    const seen: string[] = [];
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(input instanceof Request ? input.url : input);
        const auth = new Headers(init?.headers).has("Authorization") ? " +token" : "";
        seen.push(`${init?.method ?? "GET"} ${url.pathname}${url.search}${auth}`);
        return Promise.resolve(new Response('{"results":[{}]}'));
    };
    try {
        const api = new URL("https://api.example.com");
        const jwt = () => "token";
        await getAccount(api, jwt)({ npub: "npub1a" });
        await getAccount(api, jwt)({ username: "satlantis" });
        await getAccountById(api, jwt)({ id: 7 });
        await checkUsernameAvailabilityInSatlantis(api)({ name: "ann" });
        await getTimezoneInfo(api)({ lat: 1, lng: 2 });
        await addressLookup(api)({ address: "paris" });
        await getCoordinatesByAddress(api)({ searchValue: "paris" });
        await getCoordinatesByGoogleId(api)({ googleId: "ChIJ1" });
        await getLocation(api)({ id: 3 });
        await getLocationByGoogleId(api)({ googleId: "ChIJ1" });
        await getPlaceByOsmRef(api)({ osmRef: "R1" });
        await getPlaceById(api)({ id: 4 });
        await getNotifications(api, jwt)({ page: 1, limit: 10 });
        await reportContent(api, jwt)({ reportedItemId: 5, type: "event", reason: "spam" });
        // deno-lint-ignore no-explicit-any
        await signEvent(api, jwt)({ kind: 1 } as any);
    } finally {
        globalThis.fetch = original;
    }
    assertEquals(seen, [
        "GET /account/npub1a/full +token",
        "GET /account/satlantis/full",
        "GET /account/7 +token",
        "GET /accounts/username-availability?name=ann",
        "GET /geo/timezone?lat=1&lng=2",
        "GET /geo/address-lookup?address=paris",
        "GET /geo/coordinates/by-address?address=paris",
        "GET /geo/coordinates/by-google-id?googleId=ChIJ1",
        "GET /place/3",
        "GET /places/google/ChIJ1",
        "GET /destination/R1",
        "GET /destination/4",
        "GET /secure/user/notifications?page=1&limit=10 +token",
        "POST /secure/reports +token",
        "POST /secure/user/sign-event +token",
    ]);
});
