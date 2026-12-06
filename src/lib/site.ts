// The site's public address, used for absolute links (sitemap, robots,
// social previews). Set SITE_URL in production, e.g. https://memeory.dev.
// Falls back to the Better Auth URL, then to localhost for development.
export const SITE_URL = (process.env.SITE_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
