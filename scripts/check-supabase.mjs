// Checks that .env.local + your Supabase project are set up correctly.
// Run:  npm run check:supabase        (never prints your keys)
import { createClient } from "@supabase/supabase-js";

const env = process.env;
const url = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const publishable = (env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
const secret = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

let failed = 0;
const pass = (m) => console.log(`PASS  ${m}`);
const fail = (m, hint) => { failed++; console.log(`FAIL  ${m}${hint ? `\n      → ${hint}` : ""}`); };
const check = (ok, m, hint) => (ok ? pass(m) : fail(m, hint));

console.log("Checking your Supabase setup (keys are never shown)\n");

check(!!url && /^https:\/\/.+/.test(url), "NEXT_PUBLIC_SUPABASE_URL is set and starts with https://", "Copy the Project URL into .env.local");
check(!!publishable, "Publishable (or anon) key is set", "Add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local");
check(!!secret, "Secret (or service_role) key is set", "Add SUPABASE_SECRET_KEY to .env.local");
if (publishable && secret && publishable === secret) fail("The publishable and secret keys are identical", "You pasted the same key twice");
if (!url || !publishable) { console.log("\nFix the lines above first."); process.exit(1); }
if (publishable.startsWith("sb_secret_") || /service_role/.test(atob((publishable.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/") || "e30="))) {
  fail("The key in the PUBLISHABLE slot is a SECRET key", "Swap them. Secret keys must never be public. Rotate it in the dashboard if it was ever shared.");
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const visitor = createClient(url, publishable, opts);

console.log("\nAs an anonymous VISITOR (publishable key):");
const poojas = await visitor.from("pooja_types").select("id");
check(!poojas.error && (poojas.data?.length ?? 0) >= 1, `can read published poojas (${poojas.data?.length ?? 0} found)`, poojas.error?.message ?? "Did you run seed.sql? (see docs/SUPABASE_SETUP.md part C)");
const settings = await visitor.from("temple_settings").select("id");
check(!settings.error && settings.data?.length === 1, "can read the temple settings row", settings.error?.message);

for (const table of ["bookings", "donations", "contact_enquiries", "profiles", "admin_audit_logs", "rate_limits"]) {
  const r = await visitor.from(table).select("*").limit(1);
  // Either "permission denied" or an empty result are both safe. Real rows would be a leak.
  check(!!r.error || (r.data?.length ?? 0) === 0, `CANNOT read private table "${table}"`, "SECURITY PROBLEM: re-run supabase/migrations/0004_security.sql and tell me");
}
const call = await visitor.rpc("create_booking", { p_slot_id: "00000000-0000-0000-0000-000000000000", p_name: "Test", p_phone: "9999999999", p_email: null, p_note: null, p_language: "en", p_idempotency_key: "check-script-0000000001" });
check(!!call.error && /permission|denied|not exist|schema cache/i.test(call.error.message), "CANNOT call create_booking directly", "SECURITY PROBLEM: re-run 0004_security.sql");

const slots = await visitor.from("availability_slots").select("id,booked_count,capacity").limit(5);
check(!slots.error && (slots.data?.length ?? 0) >= 1, `can see open booking slots (${slots.data?.length ?? 0} shown)`, slots.error?.message);

if (secret) {
  console.log("\nAs OUR SERVER (secret key):");
  const server = createClient(url, secret, opts);
  const staff = await server.from("profiles").select("id", { count: "exact", head: true });
  check(!staff.error && (staff.count ?? 0) >= 1, `can see the staff profiles (${staff.count ?? 0}; expected at least 1, you)`, staff.error?.message ?? "Did you add yourself as super admin? (setup guide part E)");
  const rl = await server.rpc("record_rate_limit", { p_key: "check-script", p_window_seconds: 60, p_max: 5 });
  check(!rl.error && rl.data === true, "server can use the rate limiter", rl.error?.message);
  const bucket = await server.storage.getBucket("gallery");
  check(!bucket.error && bucket.data?.public === true, 'photo bucket "gallery" exists and is public', bucket.error?.message ?? "Run 0005_storage.sql");
}

console.log(failed === 0 ? "\nALL CHECKS PASSED: your Supabase project is ready." : `\n${failed} CHECK(S) FAILED. Send me the lines marked FAIL (no keys).`);
process.exit(failed === 0 ? 0 : 1);
