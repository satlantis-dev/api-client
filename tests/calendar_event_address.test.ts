import { assertEquals } from "@std/assert";
import { calendarEventAddressTags } from "../nostr-helpers.ts";

const PUBKEY = "c224c0a5a39f54c2dca4ce774a6e3168e4276361dd713bde7c8e3e419a41dbeb";

Deno.test("calendarEventAddressTags: the event's own address", () => {
    assertEquals(
        calendarEventAddressTags({ kind: 31923, pubkey: PUBKEY, dtag: "fa1fe5c3" }),
        [["a", `31923:${PUBKEY}:fa1fe5c3`]],
    );
});

Deno.test("calendarEventAddressTags: kind defaults to a time-based calendar event", () => {
    assertEquals(
        calendarEventAddressTags({ kind: 0, pubkey: PUBKEY, dtag: "d" }),
        [["a", `31923:${PUBKEY}:d`]],
    );
    assertEquals(calendarEventAddressTags({ pubkey: PUBKEY, dtag: "d" }), [["a", `31923:${PUBKEY}:d`]]);
});

Deno.test("calendarEventAddressTags: no tag without a pubkey or d tag", () => {
    assertEquals(calendarEventAddressTags({ kind: 31923, pubkey: PUBKEY, dtag: "" }), []);
    assertEquals(calendarEventAddressTags({ kind: 31923, pubkey: "", dtag: "d" }), []);
    assertEquals(calendarEventAddressTags({ kind: 31923, pubkey: null, dtag: null }), []);
    assertEquals(calendarEventAddressTags({}), []);
});
