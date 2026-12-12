"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const field = "mt-1 w-full rounded-lg border border-gold bg-white px-4 py-3 text-base";
  return (
    <form action={action} className="mt-6 grid gap-4" noValidate>
      <div>
        <label htmlFor="email" className="font-medium">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email ?? ""} key={state.email ?? "empty"} className={field} aria-describedby={state.error ? "login-error" : undefined} />
      </div>
      <div>
        <label htmlFor="password" className="font-medium">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={field} />
      </div>
      {state.error && <p id="login-error" role="alert" className="rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-maroon px-6 py-3 font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
