import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { getStaffState } from "@/lib/auth/staff";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const state = await getStaffState();
  if (state.status === "staff") redirect("/admin");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border-2 border-gold bg-ivory p-8 shadow-sm">
        <Logo className="mx-auto h-16 w-16" label="Temple logo placeholder" />
        <h1 className="mt-4 text-center font-display text-2xl font-semibold text-maroon">Temple staff sign-in</h1>
        <p className="mt-1 text-center text-sm text-ink-soft">For authorised temple staff only.</p>

        {state.status === "not-configured" ? (
          <p role="note" className="mt-6 rounded-lg border-l-4 border-gold bg-cream px-4 py-3 text-sm">
            The staff area is not connected to Supabase yet. Add the three Supabase lines to <code>.env.local</code> and restart
            the site (see <code>docs/SUPABASE_SETUP.md</code>, section F).
          </p>
        ) : (
          <>
            {state.status === "no-access" && (
              <p role="alert" className="mt-6 rounded-lg border-l-4 border-maroon bg-maroon/5 px-4 py-3 text-sm text-maroon-deep">
                {state.email} is signed in but is not an active staff member. Ask a super admin to add you.
              </p>
            )}
            <LoginForm />
          </>
        )}
      </div>
    </main>
  );
}
