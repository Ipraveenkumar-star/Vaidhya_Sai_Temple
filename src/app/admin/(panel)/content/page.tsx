import type { Metadata } from "next";
import Link from "next/link";
import { resourcesFor } from "@/lib/admin/resources";
import { requireSection } from "@/lib/auth/staff";

export const metadata: Metadata = { title: "Website content" };

export default async function ContentHub() {
  const staff = await requireSection("content");
  const list = resourcesFor(staff.role);
  return (
    <>
      <h1 className="font-display text-3xl font-semibold text-maroon">Website content</h1>
      <p className="mt-1 text-ink-soft">Choose what to edit. Changes appear on the public website within a few minutes.</p>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {list.map((r) => (
          <li key={r.key} className="rounded-xl border border-gold/50 bg-ivory p-5">
            <h2 className="font-display text-lg font-semibold text-maroon">
              <Link href={`/admin/content/${r.key}`} className="underline decoration-gold underline-offset-4 hover:text-maroon-deep">{r.label}</Link>
            </h2>
            <p className="text-ink-soft">{r.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
