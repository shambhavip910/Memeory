import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// ROUTE HANDLER with a CATCH-ALL segment: the folder name [...all] matches
// every URL under /api/auth/, for example:
//   /api/auth/verify-email?token=...      (the link in the verification email)
//   /api/auth/reset-password/<token>      (the link in the reset email)
//   /api/auth/get-session
// Better Auth handles all of them, so this file is just two lines.
export const { GET, POST } = toNextJsHandler(auth);
