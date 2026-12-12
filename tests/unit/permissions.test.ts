import { describe, expect, it } from "vitest";
import { ADMIN_SECTIONS, ROLES, canAccess, isRole, sectionsFor } from "@/lib/auth/permissions";

describe("staff permissions (must match the database rules)", () => {
  const keys = (r: (typeof ROLES)[number]) => sectionsFor(r).map((s) => s.key).sort();
  it("super admin sees everything", () => expect(keys("super_admin")).toEqual(ADMIN_SECTIONS.map((s) => s.key).sort()));
<<<<<<< HEAD
  it("editor: content, enquiries, gallery only", () => expect(keys("editor")).toEqual(["content", "enquiries", "gallery"]));
  it("booking manager: bookings and enquiries only", () => expect(keys("booking_manager")).toEqual(["bookings", "enquiries"]));
  it("finance: donations only", () => expect(keys("finance")).toEqual(["donations"]));
  it("finance can never open bookings, staff or the audit log", () => {
    for (const k of ["bookings", "staff", "audit", "content"]) expect(canAccess("finance", k)).toBe(false);
=======
  it("editor: content, translations, enquiries, gallery only", () => expect(keys("editor")).toEqual(["content", "enquiries", "gallery", "translations"]));
  it("booking manager: content (poojas), translations, bookings, enquiries", () => expect(keys("booking_manager")).toEqual(["bookings", "content", "enquiries", "translations"]));
  it("finance: content (donation categories), translations, donations", () => expect(keys("finance")).toEqual(["content", "donations", "translations"]));
  it("finance can never open bookings, staff or the audit log", () => {
    for (const k of ["bookings", "staff", "audit", "gallery"]) expect(canAccess("finance", k)).toBe(false);
>>>>>>> 2955577 (Phase 4: staff content editing, translation review, staff accounts)
  });
  it("only the super admin manages staff and reads the activity log", () => {
    for (const r of ROLES.filter((x) => x !== "super_admin")) { expect(canAccess(r, "staff")).toBe(false); expect(canAccess(r, "audit")).toBe(false); }
  });
  it("unknown sections are denied", () => expect(canAccess("super_admin", "nonsense")).toBe(false));
  it("isRole rejects anything that is not one of the four roles", () => {
    expect(["super_admin", "editor", "booking_manager", "finance"].every(isRole)).toBe(true);
    for (const bad of ["admin", "", null, undefined, 5, "SUPER_ADMIN"]) expect(isRole(bad)).toBe(false);
  });
});
