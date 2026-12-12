"use client";

import { useActionState } from "react";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/auth/permissions";
import { createStaff, resetStaffPassword, updateStaff, type StaffActionState } from "./actions";

const input = "mt-1 w-full rounded-lg border border-gold bg-white px-3 py-2 text-base";

function Credentials({ c }: { c: NonNullable<StaffActionState["credentials"]> }) {
  return (
    <div role="status" className="mt-4 rounded-xl border-2 border-gold bg-cream p-4">
      <p className="font-semibold text-maroon">Give these sign-in details to {c.name}. This is the only time the password is shown.</p>
      <dl className="mt-2 grid gap-1 text-sm">
        <div><dt className="inline font-medium">E-mail: </dt><dd className="inline">{c.email}</dd></div>
        <div><dt className="inline font-medium">Temporary password: </dt><dd className="inline"><code data-testid="temp-password" className="rounded bg-white px-2 py-0.5 text-base tracking-wide">{c.password}</code></dd></div>
      </dl>
      <p className="mt-2 text-sm text-ink-soft">Ask them to sign in and choose their own password under “My account”. Send the password privately, never in a public chat.</p>
    </div>
  );
}

export function CreateStaffForm({ canCreate }: { canCreate: boolean }) {
  const [state, action, pending] = useActionState<StaffActionState, FormData>(createStaff, {});
  return (
    <section aria-labelledby="add-staff" className="rounded-xl border border-gold/50 bg-ivory p-5">
      <h2 id="add-staff" className="font-display text-xl font-semibold text-maroon">Add a staff member</h2>
      {!canCreate ? (
        <p className="mt-2 text-sm text-ink-soft">Adding staff needs <code>SUPABASE_SECRET_KEY</code> in <code>.env.local</code>.</p>
      ) : (
        <form action={action} className="mt-3 grid gap-3 sm:grid-cols-3" noValidate>
          <div><label htmlFor="new-name" className="text-sm font-medium">Full name</label><input id="new-name" name="name" required className={input} autoComplete="off" /></div>
          <div><label htmlFor="new-email" className="text-sm font-medium">E-mail</label><input id="new-email" name="email" type="email" required className={input} autoComplete="off" /></div>
          <div>
            <label htmlFor="new-role" className="text-sm font-medium">Role</label>
            <select id="new-role" name="role" className={input} defaultValue="editor">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
          </div>
          <div className="sm:col-span-3"><button disabled={pending} className="rounded-full bg-maroon px-6 py-2.5 font-semibold text-ivory hover:bg-maroon-deep disabled:opacity-60">{pending ? "Creating…" : "Create account"}</button></div>
        </form>
      )}
      {state.error && <p role="alert" className="mt-3 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">{state.error}</p>}
      {state.ok && !state.credentials && <p role="status" className="mt-3 text-sm">{state.ok}</p>}
      {state.credentials && <Credentials c={state.credentials} />}
    </section>
  );
}

export function StaffRow({ id, name, email, role, active, isSelf }: { id: string; name: string; email: string; role: Role; active: boolean; isSelf: boolean }) {
  const [state, action, pending] = useActionState<StaffActionState, FormData>(updateStaff.bind(null, id), {});
  const [reset, resetAction, resetting] = useActionState<StaffActionState, FormData>(() => resetStaffPassword(id, name, email), {});
  return (
    <li className="rounded-xl border border-gold/50 bg-ivory p-4" data-testid={`staff-${email}`}>
      <p className="font-display text-lg font-semibold text-maroon">{name}{isSelf && <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs font-medium text-ink-soft">you</span>}</p>
      <p className="text-sm text-ink-soft">{email || "e-mail not available"}{!active && " · deactivated"}</p>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor={`role-${id}`} className="text-sm font-medium">Role</label>
          <select id={`role-${id}`} name="role" defaultValue={role} className={input}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
        </div>
        <label className="flex items-center gap-2 pb-2"><input type="checkbox" name="active" defaultChecked={active} className="h-5 w-5 accent-maroon" />Active (can sign in)</label>
        <button disabled={pending} className="rounded-full border border-maroon px-5 py-2 font-semibold text-maroon hover:bg-cream disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>
      </form>
      <form action={resetAction} className="mt-2">
        <button disabled={resetting || !email} className="text-sm font-medium text-maroon underline underline-offset-4 disabled:opacity-50">Reset password…</button>
      </form>
      {state.error && <p role="alert" className="mt-2 text-sm font-medium text-maroon-deep">{state.error}</p>}
      {state.ok && <p role="status" className="mt-2 text-sm">{state.ok}</p>}
      {reset.error && <p role="alert" className="mt-2 text-sm font-medium text-maroon-deep">{reset.error}</p>}
      {reset.credentials && <Credentials c={reset.credentials} />}
    </li>
  );
}
