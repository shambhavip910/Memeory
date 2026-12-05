"use client";

// CLIENT COMPONENTS for the auth forms. They need "use client" because they
// use React hooks (useActionState) to show errors and a "loading" button.
//
// The actual work happens in Server Actions (actions.ts). Passing a Server
// Action to <form action={...}> means:
//   - the form POSTs straight to the server, no fetch() code to write
//   - it even works before the page's JavaScript has loaded
//
// useActionState(action, initialState) gives back:
//   state      what the action returned last time (an error, a success message)
//   formAction the function to put on <form action>
//   pending    true while the server is working

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type FormState,
  logIn,
  requestPasswordReset,
  resetPassword,
  signUp,
} from "./actions";

const initialState: FormState = {};

// ---------- Small building blocks ----------

function Field({
  label,
  hint,
  ...inputProps
}: React.ComponentProps<"input"> & { label: string; hint?: string; name: string }) {
  const id = `field-${inputProps.name}`;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        className="h-11 rounded-xl bg-background/60 px-3"
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...inputProps}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

// role="alert" makes screen readers read the message out as soon as it appears.
function FormMessage({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
        {state.success}
      </p>
    );
  }
  return null;
}

function SubmitButton({ pending, children, pendingText }: { pending: boolean; children: React.ReactNode; pendingText: string }) {
  return (
    <Button type="submit" size="lg" className="h-11 w-full rounded-xl text-base" disabled={pending}>
      {pending ? pendingText : children}
    </Button>
  );
}

// ---------- The forms ----------

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);
  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Name" name="name" autoComplete="name" required defaultValue={state.values?.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
      />
      <SubmitButton pending={pending} pendingText="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function LogInForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(logIn, initialState);
  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      {/* Where to go after logging in, e.g. back to /admin. */}
      <input type="hidden" name="next" value={next ?? "/"} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      <div className="space-y-2">
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Link href="/forgot-password" className="inline-block text-sm font-medium text-primary hover:underline">
          Forgot password?
        </Link>
      </div>
      <SubmitButton pending={pending} pendingText="Logging in…">
        Log in
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);
  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      <SubmitButton pending={pending} pendingText="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPassword, initialState);
  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
      />
      <Field label="Type it again" name="confirm" type="password" autoComplete="new-password" required minLength={8} />
      <SubmitButton pending={pending} pendingText="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}
