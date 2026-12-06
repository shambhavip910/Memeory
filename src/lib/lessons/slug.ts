// Turning topics into URLs. No imports, so it's tiny and safe to use in the
// browser too (the search box uses it).

// "React Hooks" -> "react-hooks", "How DNS works?" -> "how-dns-works".
// The slug is the lesson's id and URL, so "React hooks" and "react-hooks"
// always end up as the same lesson (no duplicates).
export function toSlug(topic: string) {
  return topic
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // é -> e
    .replace(/\+\+/g, "pp") // c++ -> cpp
    .replace(/#/g, "sharp") // c# -> csharp
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

// "react-hooks" -> "react hooks" (to show a topic that has no lesson yet)
export function slugToTopic(slug: string) {
  return slug.replace(/-/g, " ");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
