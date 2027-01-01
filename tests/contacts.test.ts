import { assertEquals } from "@std/assert";
import { createContact, getContacts, getLightningContacts } from "../api/secure/wallet.ts";

Deno.test("contacts: the full list and the payable list mobile-app uses have their own paths", async () => {
    const original = globalThis.fetch;
    const seen: string[] = [];
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(input instanceof Request ? input.url : input);
        seen.push(`${init?.method} ${url.pathname} ${init?.body ?? ""}`.trim());
        return Promise.resolve(new Response("[]"));
    };
    try {
        const api = new URL("https://api.example.com");
        await getContacts(api, () => "token")();
        await getLightningContacts(api, () => "token")();
        await createContact(api, () => "token")({ name: "Ann", contactAccountId: 7 });
    } finally {
        globalThis.fetch = original;
    }
    assertEquals(seen, [
        "GET /secure/user/contacts",
        "GET /secure/wallet/contacts",
        'POST /secure/user/contacts {"name":"Ann","contactAccountId":7}',
    ]);
});
