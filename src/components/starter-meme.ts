// A starter cartoon described in code, without asking the database.
// Used where the database may be the thing that broke (the error page) or
// isn't worth a query (the 404 page). The images live in /public/memes and
// are original Memeory drawings, 800 × 600.
const topBottom = [
  { id: "top", label: "Top text", x: 4, y: 3, w: 92, h: 24 },
  { id: "bottom", label: "Bottom text", x: 4, y: 73, w: 92, h: 24 },
];

export function starterMeme(id: "robot-shrug" | "server-fire" | "bug-hunt", altText: string) {
  return { imageUrl: `/memes/${id}.svg`, width: 800, height: 600, altText, captionSlots: topBottom };
}
