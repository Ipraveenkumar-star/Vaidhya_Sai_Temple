"use client";

import { useActionState } from "react";
import { changePassword, type PasswordState } from "./actions";

const input = "mt-1 w-full rounded-lg border border-gold bg-white px-3 py-2 text-base";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {});
  return (
    <form action={action} className="mt-4 grid max-w-md gap-4" noValidate>
      <div><label htmlFor="current" className="font-medium">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required className={input} /></div>
      <div><label htmlFor="next" className="font-medium">New password (at least 12 characters)</label><input id="next" name="next" type="password" autoComplete="new-password" required className={input} /></div>
      <div><label htmlFor="confirm" className="font-medium">New password again</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={input} /></div>
      {state.error && <p role="alert" className="rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">Password changed.</p>}
      <div><button disabled={pending} className="rounded-full bg-maroon px-6 py-2.5 font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">{pending ? "Changing…" : "Change password"}</button></div>
    </form>
  );
}
