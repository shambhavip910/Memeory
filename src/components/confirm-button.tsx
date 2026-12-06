"use client";

// CLIENT COMPONENT: a submit button that asks "Are you sure?" first.
// If you click Cancel, the form (and its Server Action) never runs.
export function ConfirmButton({
  message,
  ...props
}: React.ComponentProps<"button"> & { message: string }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    />
  );
}
