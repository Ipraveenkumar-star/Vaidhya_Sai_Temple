"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { createUserClient } from "@/lib/supabase/server";

export interface LoginState {
  error?: string;
  /** Kept so the e-mail box is not wiped after a failed attempt. */
  email?: string;
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

/** Best-effort visitor address, used only to slow down password guessing. */
async function clientKey(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const typedEmail = typeof formData.get("email") === "string" ? (formData.get("email") as string).trim() : "";
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Please enter a valid e-mail address and your password.", email: typedEmail };

  const supabase = await createUserClient();
  if (!supabase) return { error: "The staff area is not set up yet (Supabase keys are missing).", email: typedEmail };

  // Slow down password guessing: 10 attempts per visitor address per 15 minutes.
  const service = createServiceClient();
  if (service) {
    const { data: allowed, error } = await service.rpc("record_rate_limit", {
      p_key: `login:${await clientKey()}`,
      p_window_seconds: 900,
      p_max: 10,
    });
    if (!error && allowed === false) return { error: "Too many attempts. Please wait 15 minutes and try again.", email: typedEmail };
  }

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // One message for every failure, so nobody can discover which e-mails exist.
  if (error) {
    // The reason goes to the server log only (never the password), to help whoever runs the site.
    console.error(`[login] Supabase refused the sign-in: ${error.name} (status ${error.status ?? "none"}): ${error.message}`);
    return { error: "Incorrect e-mail or password.", email: typedEmail };
  }

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createUserClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}
