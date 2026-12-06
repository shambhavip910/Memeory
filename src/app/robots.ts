import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// ROBOTS: a special file served as /robots.txt. It asks search engines to
// skip private or useless pages (they're protected by login anyway).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/workspace", "/api", "/report", "/login", "/signup"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
