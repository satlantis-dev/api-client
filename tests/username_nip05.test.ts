import { assertEquals } from "@std/assert";
import { nip05ForNewUsername } from "../sdk.ts";

Deno.test("nip05ForNewUsername", async (t) => {
    await t.step("a first username gets a Satlantis nip05", () => {
        assertEquals(nip05ForNewUsername({ username: "alice" }, {}, {}), "alice@satlantis.io");
        assertEquals(
            nip05ForNewUsername({ username: " alice ", nip05: "" }, { username: "", nip05: "" }, {
                nip05: "",
            }),
            "alice@satlantis.io",
        );
    });
    await t.step("so does a changed username when there is no nip05 yet", () => {
        assertEquals(nip05ForNewUsername({ username: "bob" }, { username: "alice" }, {}), "bob@satlantis.io");
    });
    await t.step("a save that leaves the username alone adds nothing", () => {
        assertEquals(nip05ForNewUsername({ username: "alice" }, { username: "alice" }, {}), undefined);
        assertEquals(nip05ForNewUsername({}, {}, {}), undefined);
    });
    await t.step("an existing nip05 is kept, wherever it is", () => {
        const other = "alice@example.com";
        assertEquals(nip05ForNewUsername({ username: "a", nip05: other }, {}, {}), undefined);
        assertEquals(nip05ForNewUsername({ username: "a" }, { nip05: other }, {}), undefined);
        assertEquals(nip05ForNewUsername({ username: "a" }, {}, { nip05: other }), undefined);
    });
    await t.step("a malformed nip05 in the kind 0 counts as none", () => {
        assertEquals(nip05ForNewUsername({ username: "a" }, {}, { nip05: {} }), "a@satlantis.io");
    });
});
