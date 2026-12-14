import { formatDate, formatTime } from "@/lib/time/ist";
import type { Locale } from "@/i18n/routing";

export interface SlotRow { id: string; pooja_type_id: string; slot_date: string; start_time: string; capacity: number; booked_count: number }

export interface BookableSlot { id: string; label: string; left: number }
export interface BookablePooja {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  offering: string | null;
  slots: BookableSlot[];
}

const hhmm = (t: string) => t.slice(0, 5);

/** Places still free in a slot (never negative). */
export const placesLeft = (s: Pick<SlotRow, "capacity" | "booked_count">): number => Math.max(0, s.capacity - s.booked_count);

/**
 * Groups open slots under their pooja, drops full or past ones, sorts by date and time,
 * and formats the labels in the visitor's language. Pure function: easy to test.
 */
export function groupBookable(
  poojas: { id: string; name: string; description: string; durationMin: number; offering: string | null }[],
  slots: SlotRow[],
  todayIst: string,
  locale: Locale,
): BookablePooja[] {
  return poojas
    .map((p) => ({
      ...p,
      slots: slots
        .filter((s) => s.pooja_type_id === p.id && s.slot_date >= todayIst && placesLeft(s) > 0)
        .sort((a, b) => (a.slot_date + hhmm(a.start_time)).localeCompare(b.slot_date + hhmm(b.start_time)))
        .map((s) => ({ id: s.id, label: `${formatDate(s.slot_date, locale)} · ${formatTime(hhmm(s.start_time), locale)}`, left: placesLeft(s) })),
    }))
    .filter((p) => p.slots.length > 0);
}
