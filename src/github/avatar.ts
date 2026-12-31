const ALLOWED_HOSTS = new Set([
  "avatars.githubusercontent.com",
  "github.com",
  "www.github.com",
]);
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);
const MAX_BYTES = 2_000_000;
const REQUEST_TIMEOUT_MS = 15_000;

export function isAllowedAvatarUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && ALLOWED_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export async function fetchAvatarDataUri(
  url: string,
): Promise<string | undefined> {
  if (!isAllowedAvatarUrl(url)) return undefined;

  try {
    const res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) return undefined;

    const type = res.headers.get("content-type")?.split(";")[0]?.trim() || "";
    if (!ALLOWED_TYPES.has(type)) return undefined;

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_BYTES) return undefined;

    return `data:${type};base64,${buffer.toString("base64")}`;
  } catch {
    return undefined;
  }
}
