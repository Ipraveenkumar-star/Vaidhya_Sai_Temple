import type { Metadata } from "next";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/staff";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "My account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const staff = await requireStaff();
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">My account</h1>
      <dl className="mt-4 grid gap-1">
        <div><dt className="inline font-medium">Name: </dt><dd className="inline">{staff.name}</dd></div>
        <div><dt className="inline font-medium">E-mail: </dt><dd className="inline">{staff.email}</dd></div>
        <div><dt className="inline font-medium">Role: </dt><dd className="inline">{ROLE_LABELS[staff.role]}</dd></div>
      </dl>
      <h2 className="mt-8 font-display text-xl font-semibold text-maroon">Change my password</h2>
      <p className="mt-1 text-sm text-ink-soft">Use a long password only you know. If a super admin gave you a temporary password, change it here now.</p>
      <PasswordForm />
    </>
  );
}
