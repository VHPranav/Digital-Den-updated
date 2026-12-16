// Sanity requests are cached with `force-cache`, and that cache lives in .next/cache, which
// Cloudflare's builds reuse. A tag unique to each build (or dev-server start) gives every
// build a fresh cache key, so a deploy always shows the current Sanity content.
// Sanity accepts `tag` as a request label and ignores it for results.
export const SANITY_BUILD_TAG = `build-${Date.now().toString(36)}`;
