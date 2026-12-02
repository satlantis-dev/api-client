import { copyURL, handleResponse } from "../../helpers/_helper.ts";
import { safeFetch } from "../../helpers/safe-fetch.ts";
import type { func_GetJwt } from "../../sdk.ts";

// The backend builds the object key from the JWT's account ([directory/]<npub>-<ms>-<random>-<filename>),
// so no Nostr signer is needed: requiring one refused uploads from accounts whose signer couldn't be built.
export const presign = (urlArg: URL, getJwt: func_GetJwt) =>
async (args: {
    filename: string;
    // Only "location_photos" is accepted by the backend.
    directory?: string;
    // MIME type of the file. Signed into the URL: the PUT must send the same Content-Type header.
    content_type?: string;
}) => {
    const jwtToken = getJwt();
    if (jwtToken == "") {
        return new Error("jwt token is empty");
    }

    const url = copyURL(urlArg);
    url.pathname = `/secure/presign`;

    const headers = new Headers();
    headers.set("Authorization", `Bearer ${jwtToken}`);

    const response = await safeFetch(url, {
        method: "POST",
        body: JSON.stringify({
            filename: args.filename,
            ...(args.directory ? { directory: args.directory } : {}),
            ...(args.content_type ? { content_type: args.content_type } : {}),
        }),
        headers,
    });
    if (response instanceof Error) {
        return response;
    }
    return handleResponse<{ url: string }>(response);
};
