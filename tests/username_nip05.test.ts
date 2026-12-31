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
    await t.step("a rename replaces the old Satlantis nip05, wherever it is", () => {
        const old = "alice@satlantis.io";
        const stored = { username: "alice", nip05: old };
        assertEquals(nip05ForNewUsername({ username: "bob" }, stored, { nip05: old }), "bob@satlantis.io");
        assertEquals(nip05ForNewUsername({ username: "bob", nip05: old }, stored, {}), "bob@satlantis.io");
        assertEquals(
            nip05ForNewUsername({ username: "bob" }, {}, { nip05: "Alice@Satlantis.io" }),
            "bob@satlantis.io",
        );
    });
    await t.step("so is a Satlantis nip05 without a name", () => {
        assertEquals(
            nip05ForNewUsername({ username: "bob" }, { nip05: "@satlantis.io" }, {}),
            "bob@satlantis.io",
        );
    });
    await t.step("a nip05 from another provider wins over an old Satlantis one", () => {
        assertEquals(
            nip05ForNewUsername({ username: "bob" }, { username: "alice", nip05: "alice@satlantis.io" }, {
                nip05: "alice@example.com",
            }),
            undefined,
        );
        assertEquals(nip05ForNewUsername({ username: "a" }, { nip05: "a@notsatlantis.io" }, {}), undefined);
    });
    await t.step("a nip05 from another provider is kept, wherever it is", () => {
        const other = "alice@example.com";
        assertEquals(nip05ForNewUsername({ username: "a", nip05: other }, {}, {}), undefined);
        assertEquals(nip05ForNewUsername({ username: "a" }, { nip05: other }, {}), undefined);
        assertEquals(nip05ForNewUsername({ username: "a" }, {}, { nip05: other }), undefined);
    });
    await t.step("a malformed nip05 in the kind 0 counts as none", () => {
        assertEquals(nip05ForNewUsername({ username: "a" }, {}, { nip05: {} }), "a@satlantis.io");
    });
});
