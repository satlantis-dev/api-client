import { assertEquals } from "@std/assert";
import { parseNoteTags } from "../nostr-helpers.ts";

Deno.test("parseNoteTags: stored tags back as Nostr tags", () => {
    assertEquals(parseNoteTags('[["a","31923:pk:d"],["e","id","","reply"]]'), [
        ["a", "31923:pk:d"],
        ["e", "id", "", "reply"],
    ]);
});

Deno.test("parseNoteTags: nothing usable gives no tags", () => {
    assertEquals(parseNoteTags(null), []);
    assertEquals(parseNoteTags(""), []);
    assertEquals(parseNoteTags("not json"), []);
    assertEquals(parseNoteTags('{"a":1}'), []);
    assertEquals(parseNoteTags('[["a",1],[],"x",["p","pk"]]'), [["p", "pk"]]);
});
