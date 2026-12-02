import { assertEquals, assertInstanceOf } from "@std/assert";
import { InMemoryAccountContext } from "@blowater/nostr-sdk";
import { Client, type func_GetNostrSigner } from "../sdk.ts";
import { ApiError } from "../helpers/_helper.ts";

const PRESIGNED_URL = "https://bucket.s3.amazonaws.com/abc-123-photo.jpg?X-Amz-Signature=sig";
const CDN_URL = "https://cdn.example.com";

// Stubs the presign POST and the S3 PUT; no network.
const withStubbedFetch = async (putStatus: number, run: (requests: Request[]) => Promise<void>) => {
    const originalFetch = globalThis.fetch;
    const requests: Request[] = [];
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);
        requests.push(request);
        if (request.method === "POST") {
            return Promise.resolve(new Response(JSON.stringify({ url: PRESIGNED_URL }), { status: 200 }));
        }
        return Promise.resolve(
            new Response(putStatus === 200 ? "" : "<Error>SignatureDoesNotMatch</Error>", {
                status: putStatus,
            }),
        );
    };
    try {
        await run(requests);
    } finally {
        globalThis.fetch = originalFetch;
    }
};

const newClient = (
    getNostrSigner: func_GetNostrSigner = async () => InMemoryAccountContext.Generate(),
) => {
    const client = Client.New({
        baseURL: "https://api.example.com",
        relay_url: "wss://relay.example.com",
        aws_cdn_url: CDN_URL,
        getJwt: () => "jwt",
        getNostrSigner,
    });
    if (client instanceof Error) throw client;
    return client;
};

Deno.test("uploadFile returns an ApiError when S3 rejects the PUT", async () => {
    await withStubbedFetch(403, async () => {
        const result = await newClient().uploadFile({
            file: new File(["x"], "photo.jpg", { type: "image/jpeg" }),
        });
        assertInstanceOf(result, ApiError);
        assertEquals(result.status, 403);
    });
});

Deno.test("uploadFile returns the CDN URL and sends the file type when S3 accepts the PUT", async () => {
    await withStubbedFetch(200, async (requests) => {
        const result = await newClient().uploadFile({
            file: new File(["x"], "photo.jpg", { type: "image/jpeg" }),
        });
        if (result instanceof Error) throw result;
        assertEquals(result.toString(), `${CDN_URL}/abc-123-photo.jpg`);

        const [presignRequest, putRequest] = requests;
        assertEquals((await presignRequest.json()).content_type, "image/jpeg");
        assertEquals(putRequest.headers.get("Content-Type"), "image/jpeg");
    });
});

// The backend builds the object key from the JWT's account, so an upload must not need a Nostr signer:
// a missing stored key, an unloaded NIP-07 extension or an expired NIP-46 session would block it (SAT-5934).
Deno.test("uploadFile works without a Nostr signer and sends the bare filename", async () => {
    await withStubbedFetch(200, async (requests) => {
        const result = await newClient(async () => new Error("not signed in")).uploadFile({
            file: new File(["x"], "photo.jpg", { type: "image/jpeg" }),
        });
        if (result instanceof Error) throw result;
        assertEquals(result.toString(), `${CDN_URL}/abc-123-photo.jpg`);

        const [presignRequest] = requests;
        assertEquals(await presignRequest.json(), { filename: "photo.jpg", content_type: "image/jpeg" });
    });
});

Deno.test("uploadFile sends the directory as its own field", async () => {
    await withStubbedFetch(200, async (requests) => {
        const result = await newClient().uploadFile({
            file: new File(["x"], "beach.jpg", { type: "image/jpeg" }),
            directory: "location_photos",
        });
        if (result instanceof Error) throw result;

        const [presignRequest] = requests;
        assertEquals(await presignRequest.json(), {
            filename: "beach.jpg",
            directory: "location_photos",
            content_type: "image/jpeg",
        });
    });
});
