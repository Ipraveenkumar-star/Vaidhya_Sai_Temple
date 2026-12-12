import { AdminNav, type NavItem } from "@/components/admin/AdminNav";
import { ROLE_LABELS, sectionsFor } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/staff";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const items: NavItem[] = [
    { href: "/admin", label: "Dashboard" },
    ...sectionsFor(staff.role).filter((s) => s.href).map((s) => ({ href: s.href as string, label: s.label })),
    { href: "/admin/account", label: "My account" },
  ];
  return (
    <>
      <header className="border-b border-gold/60 bg-ivory">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="font-display text-lg font-semibold text-maroon">Temple staff area</p>
          <div className="flex items-center gap-4 text-sm">
            <span>{staff.name} · <strong>{ROLE_LABELS[staff.role]}</strong></span>
            <form action={logoutAction}><button className="rounded-full border border-maroon px-4 py-1.5 font-semibold text-maroon hover:bg-cream">Sign out</button></form>
          </div>
        </div>
      </header>
      <AdminNav items={items} />
      <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>
    </>
  );
}
