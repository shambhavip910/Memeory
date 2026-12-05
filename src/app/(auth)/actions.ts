"use server";

// SERVER ACTIONS: functions that run on the server but can be called straight
// from a <form>. The "use server" line at the top makes every export here a
// Server Action. The browser never sees this code; it just POSTs the form.
//
// Each action gets (previousState, formData) because the forms use React's
// useActionState hook, and returns a new state: an error to show, or a
// success message. On success some actions redirect() instead.

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-redirect";

export type FormState = {
  error?: string;
  success?: string;
  // Echo typed values back so a failed submit doesn't wipe the form.
  values?: Record<string, string>;
};

// Zod checks the form input before we touch the database.
const email = z.string().trim().toLowerCase().pipe(z.email("That email doesn't look right."));
const password = z
  .string()
  .min(8, "Password needs at least 8 characters.")
  .max(128, "Password can be at most 128 characters.");

// Turn Better Auth's error codes into friendly sentences.
function friendlyError(error: unknown): string {
  if (error instanceof APIError) {
    switch (error.body?.code) {
      case "INVALID_EMAIL_OR_PASSWORD":
        return "Wrong email or password.";
      case "EMAIL_NOT_VERIFIED":
        return "Please confirm your email first. We just sent you a fresh link.";
      case "INVALID_TOKEN":
        return "This link has expired or was already used. Ask for a new one.";
      case "PASSWORD_TOO_SHORT":
      case "PASSWORD_TOO_LONG":
        return "Password must be 8 to 128 characters.";
    }
    if (error.status === "TOO_MANY_REQUESTS") return "Too many tries. Wait a minute and try again.";
    return error.body?.message ?? "Something went wrong. Please try again.";
  }
  console.error(error);
  return "Something went wrong on our side. Please try again.";
}

// ---------- Sign up ----------

const signUpSchema = z.object({ name: z.string().trim().min(1, "Tell us your name.").max(60), email, password });

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  try {
    await auth.api.signUpEmail({
      body: { ...parsed.data, callbackURL: "/verified" },
      headers: await headers(),
    });
  } catch (error) {
    return { error: friendlyError(error), values };
  }

  // No session yet: requireEmailVerification means they must click the link.
  // (Better Auth answers the same way for an email that already has an
  // account, so nobody can use this form to find out who's signed up.)
  redirect(`/check-email?email=${encodeURIComponent(parsed.data.email)}`);
}

// ---------- Log in ----------

const logInSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });

export async function logIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = logInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  try {
    // The nextCookies() plugin (src/lib/auth.ts) puts the session cookie on
    // this response, so the browser is logged in after this line.
    await auth.api.signInEmail({
      body: { ...parsed.data, callbackURL: "/verified" },
      headers: await headers(),
    });
  } catch (error) {
    return { error: friendlyError(error), values };
  }

  // redirect() must stay OUTSIDE try/catch: it works by throwing.
  redirect(safeNextPath(formData.get("next")));
}

// ---------- Log out ----------

export async function logOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

// ---------- Forgot password ----------

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message, values: { email: String(formData.get("email") ?? "") } };

  try {
    await auth.api.requestPasswordReset({
      body: { email: parsed.data, redirectTo: "/reset-password" },
      headers: await headers(),
    });
  } catch (error) {
    return { error: friendlyError(error), values: { email: parsed.data } };
  }

  // Same message whether or not the account exists (privacy).
  return { success: "If that email has an account, a reset link is on its way. Check your inbox." };
}

// ---------- Reset password (from the email link) ----------

const resetSchema = z
  .object({ token: z.string().min(1), password, confirm: z.string() })
  .refine((data) => data.password === data.confirm, { message: "The two passwords don't match." });

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await auth.api.resetPassword({
      body: { token: parsed.data.token, newPassword: parsed.data.password },
      headers: await headers(),
    });
  } catch (error) {
    return { error: friendlyError(error) };
  }

  redirect("/login?reset=1");
}
