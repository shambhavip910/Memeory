import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendEmail } from "@/lib/email";

// BETTER AUTH SETUP: the one place where login rules live.
// Better Auth reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from .env.local.
//
// It gives us:
//   - API endpoints under /api/auth/* (see src/app/api/auth/[...all]/route.ts)
//   - auth.api.*  functions we call from Server Components / Server Actions
//     (signUpEmail, signInEmail, getSession, signOut, ...)

export const auth = betterAuth({
  // Store users, sessions, etc. in our Postgres through Drizzle.
  database: drizzleAdapter(db, { provider: "pg", schema }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // No logging in until the email address is confirmed.
    requireEmailVerification: true,
    // A password reset logs out every other device.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your Memeory password",
        heading: "Forgot your password? It happens. 🫠",
        text: "Click the button to choose a new one. The link works for 1 hour.",
        buttonLabel: "Choose a new password",
        url,
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    // Trying to log in before verifying sends a fresh link.
    sendOnSignIn: true,
    // Clicking the link in the email also logs you in.
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Confirm your Memeory email",
        heading: "One click and you're in 🎉",
        text: "Confirm your email address to start saving notes and memes. The link works for 1 hour.",
        buttonLabel: "Confirm my email",
        url,
      });
    },
  },

  user: {
    // Our extra column on the user table (see src/db/schema.ts).
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
        // input: false = a visitor can't send role: "admin" in the sign-up form.
        input: false,
      },
    },
  },

  // Limits repeated attempts (e.g. password guessing). Saved in the
  // rate_limit table. Better Auth only turns this on in production.
  rateLimit: { storage: "database" },

  // nextCookies lets Server Actions set the login cookie. Keep it LAST.
  plugins: [nextCookies()],
});

// Types inferred from the config above, including our `role` field.
export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];
