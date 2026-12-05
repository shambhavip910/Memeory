// After logging in we send people back where they came from (?next=/admin).
// Only allow paths on OUR site: "//evil.com" or "https://evil.com" would let
// someone craft a login link that lands users on a fake site.
export function safeNextPath(value: unknown, fallback = "/") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
