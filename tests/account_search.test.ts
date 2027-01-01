import { assertEquals } from "@std/assert";
import { getAccountsBySearch } from "../api/secure/account.ts";

Deno.test("getAccountsBySearch: the host context is sent only when given", async () => {
    const original = globalThis.fetch;
    const seen: URL[] = [];
    globalThis.fetch = (input: RequestInfo | URL) => {
        seen.push(new URL(input instanceof Request ? input.url : input));
        return Promise.resolve(new Response("[]"));
    };
    try {
        const search = getAccountsBySearch(new URL("https://api.example.com"), () => "token");
        await search({ username: "ann" });
        await search({ username: "ann", eventId: 7 });
        await search({ username: "ann", communityId: 9 });
        await search({ username: "ann", asHost: true });
    } finally {
        globalThis.fetch = original;
    }
    assertEquals(seen.map((url) => url.search), [
        "?username=ann",
        "?username=ann&event_id=7",
        "?username=ann&community_id=9",
        "?username=ann&as_host=true",
    ]);
});

Deno.test("getAccountsBySearch: works signed out, without an Authorization header", async () => {
    const original = globalThis.fetch;
    const seen: (string | null)[] = [];
    globalThis.fetch = (_input: RequestInfo | URL, init?: RequestInit) => {
        seen.push(new Headers(init?.headers).get("Authorization"));
        return Promise.resolve(new Response("[]"));
    };
    try {
        for (const token of ["", "token"]) {
            await getAccountsBySearch(new URL("https://api.example.com"), () => token)({ username: "ann" });
        }
    } finally {
        globalThis.fetch = original;
    }
    assertEquals(seen, [null, "Bearer token"]);
});
