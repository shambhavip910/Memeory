import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// WHERE UPLOADED IMAGES GO
//
// Production: Cloudflare R2 (cheap file storage). R2 speaks the same
// language as Amazon S3, so we use Amazon's official S3 library and point
// it at Cloudflare.
//
// Local development without R2 set up: files are saved in public/uploads/,
// which Next.js serves like any other public file. (That folder is
// git-ignored.) This fallback is refused in production, because servers like
// Vercel throw away files written to their disk.

const r2Configured = Boolean(
  process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET &&
    process.env.R2_PUBLIC_URL,
);

export const storageMode = r2Configured ? "Cloudflare R2" : "local folder (public/uploads)";

const r2 = r2Configured
  ? new S3Client({
      region: "auto", // R2 doesn't use regions; "auto" is what Cloudflare asks for
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    })
  : null;

// Saves the file and returns the public URL to show it with.
// `key` is the file's path inside the storage, e.g. "memes/robot-shrug-k3j9.png".
export async function saveFile(key: string, bytes: Uint8Array, contentType: string): Promise<string> {
  if (r2) {
    await r2.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: bytes,
        ContentType: contentType,
        // The file name is unique per upload, so browsers may cache it forever.
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return `${process.env.R2_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Image uploads need Cloudflare R2 in production. Set the R2_* variables.");
  }

  const filePath = path.join(process.cwd(), "public", "uploads", key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes);
  return `/uploads/${key}`;
}
