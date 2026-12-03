// Streams Jamendo audio through our own origin.
//
// Why: the visualizer needs CORS access to the audio, but Jamendo's CDN caches the
// Access-Control-Allow-Origin header of whoever requested a file first, so direct requests
// fail at random. Same-origin audio always works. Range requests are passed through, so
// seeking and partial loading behave like a normal audio file.
//
// Only numeric Jamendo track ids are accepted and the upstream host is fixed, so this can't
// be used to fetch arbitrary URLs.

const UPSTREAM = "https://prod-1.storage.jamendo.com/";
const PASS_HEADERS = ["content-type", "content-length", "content-range", "accept-ranges", "last-modified", "etag"];

export async function GET(request: Request, ctx: RouteContext<"/api/stream/[id]">) {
  const { id } = await ctx.params;
  if (!/^\d{1,12}$/.test(id)) return new Response("Not found", { status: 404 });

  const upstreamUrl = new URL(UPSTREAM);
  upstreamUrl.searchParams.set("trackid", id);
  upstreamUrl.searchParams.set("format", "mp31");

  const range = request.headers.get("range");
  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers: range ? { range } : {},
      signal: request.signal,
      cache: "no-store",
    });
  } catch {
    return new Response("Audio unavailable", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("Audio unavailable", { status: upstream.status === 404 ? 404 : 502 });

  const headers = new Headers();
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.has("accept-ranges")) headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=86400, immutable");

  return new Response(upstream.body, { status: upstream.status, headers });
}
