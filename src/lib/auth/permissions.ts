/** Staff roles and what each may open in the admin area. (The DATABASE enforces this too.) */
export const ROLES = ["super_admin", "editor", "booking_manager", "finance"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super admin",
  editor: "Editor",
  booking_manager: "Booking manager",
  finance: "Finance",
};

export interface AdminSection {
  key: string;
  label: string;
  description: string;
  roles: Role[];
  /** Project phase in which this screen is built. */
  phase: number;
<<<<<<< HEAD
}

export const ADMIN_SECTIONS: AdminSection[] = [
  { key: "content", label: "Website content", description: "Edit pages, timings, events, poojas, songs and translations.", roles: ["super_admin", "editor"], phase: 4 },
=======
  /** Where it lives. Only set once the screen exists. */
  href?: string;
}

const ALL: Role[] = ["super_admin", "editor", "booking_manager", "finance"];

export const ADMIN_SECTIONS: AdminSection[] = [
  { key: "content", label: "Website content", description: "Edit temple details, timings, events, poojas and more, in three languages.", roles: ALL, phase: 4, href: "/admin/content" },
  { key: "translations", label: "Translation review", description: "See which Tamil, Hindi and English texts are draft, reviewed or approved.", roles: ALL, phase: 4, href: "/admin/translations" },
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
  { key: "bookings", label: "Pooja bookings", description: "Review and approve or decline booking requests.", roles: ["super_admin", "booking_manager"], phase: 5 },
  { key: "donations", label: "Donations", description: "View donation records (test mode first).", roles: ["super_admin", "finance"], phase: 6 },
  { key: "enquiries", label: "Enquiries", description: "Messages sent through the contact form.", roles: ["super_admin", "editor", "booking_manager"], phase: 7 },
  { key: "gallery", label: "Gallery and bhajans", description: "Upload photos and manage songs.", roles: ["super_admin", "editor"], phase: 7 },
<<<<<<< HEAD
  { key: "staff", label: "Staff accounts", description: "Add staff and set their roles.", roles: ["super_admin"], phase: 4 },
  { key: "audit", label: "Activity log", description: "Who changed what, and when.", roles: ["super_admin"], phase: 4 },
=======
  { key: "staff", label: "Staff accounts", description: "Add staff, set their roles, deactivate or reset passwords.", roles: ["super_admin"], phase: 4, href: "/admin/staff" },
  { key: "audit", label: "Activity log", description: "Who changed what, and when.", roles: ["super_admin"], phase: 4, href: "/admin/audit" },
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function sectionsFor(role: Role): AdminSection[] {
  return ADMIN_SECTIONS.filter((s) => s.roles.includes(role));
}

export function canAccess(role: Role, key: string): boolean {
  return ADMIN_SECTIONS.some((s) => s.key === key && s.roles.includes(role));
}
