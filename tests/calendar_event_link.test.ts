import { assert, assertEquals } from "@std/assert";
import { InMemoryAccountContext } from "@blowater/nostr-sdk";
import { webAppOrigin, withSatlantisLink } from "../nostr-helpers.ts";
import { Client } from "../sdk.ts";

const URL_7 = "https://www.satlantis.io/events/7";

// The api removes these exact texts (services/event.nostr.link.go and its test).
Deno.test("withSatlantisLink: closes the description and opens the summary with the link", () => {
    assertEquals(withSatlantisLink({ title: "Meetup", description: "Hi", summary: "Hi" }, URL_7), {
        description: `Hi\n\n*Find this event on Satlantis (${URL_7}). RSVPs must be done there.*`,
        summary: `RSVP on Satlantis: ${URL_7}\n\nHi`,
        tags: [["r", URL_7], ["alt", `Meetup: ${URL_7}`]],
    });
});

Deno.test("withSatlantisLink: without a description or summary", () => {
    const { description, summary } = withSatlantisLink({ title: "M", description: "", summary: "" }, URL_7);
    assertEquals(description, `*Find this event on Satlantis (${URL_7}). RSVPs must be done there.*`);
    assertEquals(summary, `RSVP on Satlantis: ${URL_7}`);
});

Deno.test("webAppOrigin: dev and production", () => {
    assertEquals(webAppOrigin(new URL("https://api-dev.satlantis.io")), "https://dev.satlantis.io");
    assertEquals(webAppOrigin(new URL("https://api.satlantis.io")), "https://www.satlantis.io");
});

// Offline: fetch is stubbed. Returns what the client asked the api for, the signed event last.
const saveEvent = async (save: (client: Client) => Promise<unknown>) => {
    const signer = InMemoryAccountContext.Generate();
    const client = Client.New({
        baseURL: "https://api.satlantis.io",
        relay_url: "wss://relay.example.test",
        aws_cdn_url: "https://cdn.example.test",
        getJwt: () => "jwt",
        getNostrSigner: async () => signer,
    });
    if (client instanceof Error) throw client;
    // deno-lint-ignore no-explicit-any
    let event: any;
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
        const body = init?.body ?? (input instanceof Request ? await input.text() : "");
        if (body) event = JSON.parse(String(body)).event;
        return new Response(JSON.stringify({ id: 7, dtag: "stored", isExternallyManaged: true }), {
            status: 200,
        });
    };
    try {
        const result = await save(client);
        assert(!(result instanceof Error), String(result));
    } finally {
        globalThis.fetch = realFetch;
    }
    // deno-lint-ignore no-explicit-any
    const tags = (name: string) => event.tags.filter((t: any) => t[0] === name).map((t: any) => t[1]);
    return { content: event.content as string, tags };
};

const args = {
    description: "Hi",
    summary: "Hi",
    title: "Meetup",
    placeATag: undefined,
    calendarEventType: "Meetup",
    url: "https://meet.example.test/join",
    imageURL: "",
    startDate: new Date(0),
    endDate: new Date(3600_000),
    timezone: "UTC",
    geoHash: "",
    location: "",
    venue: "",
    calendarEventTags: "",
    placeId: undefined,
    website: "",
    googleMapsUri: "",
    venueName: "",
    googlePlaceId: "",
};

Deno.test("createCalendarEvent: links by d tag, after the event's own r tag", async () => {
    const { content, tags } = await saveEvent((c) => c.createCalendarEvent(args));
    const link = `https://www.satlantis.io/events/${tags("d")[0]}`;
    assertEquals(content, withSatlantisLink(args, link).description);
    assertEquals(tags("summary"), [`RSVP on Satlantis: ${link}\n\nHi`]);
    assertEquals(tags("r"), [args.url, link]);
});

Deno.test("updateCalendarEvent: links by id", async () => {
    const { tags } = await saveEvent((c) =>
        c.updateCalendarEvent({ ...args, calendarEventId: 7, dTag: "d", isExternallyManaged: false })
    );
    assertEquals(tags("d"), ["d"]);
    assertEquals(tags("r"), [args.url, URL_7]);
});

Deno.test("externally managed events get no link", async () => {
    const saves: ((c: Client) => Promise<unknown>)[] = [
        (c) => c.createCalendarEvent({ ...args, isExternallyManaged: true }),
        (c) => c.updateCalendarEvent({ ...args, calendarEventId: 7, dTag: "d", isExternallyManaged: true }),
        // Not told: the stored event says so.
        (c) => c.updateCalendarEvent({ ...args, calendarEventId: 7, dTag: "d" }),
    ];
    for (const save of saves) {
        const { content, tags } = await saveEvent(save);
        assertEquals([content, tags("summary"), tags("r"), tags("alt")], ["Hi", ["Hi"], [args.url], []]);
    }
});
