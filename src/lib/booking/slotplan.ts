/** Planning of slots to create. Pure functions so they can be tested without a database. */

export const MAX_BULK_SLOTS = 200;
export const MAX_DAYS_AHEAD = 120;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function toUtc(d: string): Date | null {
  if (!DATE.test(d)) return null;
  const [y, m, day] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day ? dt : null;
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (d: string, n: number): string => { const dt = toUtc(d)!; dt.setUTCDate(dt.getUTCDate() + n); return iso(dt); };

export interface SlotPlanInput { from: string; to: string; weekdays: number[]; time: string; capacity: number; today: string }
export type SlotPlan = { ok: true; dates: string[] } | { ok: false; error: string };

/** Which dates a bulk request would create. Refuses past dates, dates too far ahead, and runaway sizes. */
export function planSlotDates(i: SlotPlanInput): SlotPlan {
  const from = toUtc(i.from), to = toUtc(i.to);
  if (!from || !to) return { ok: false, error: "Enter real start and end dates." };
  if (!TIME.test(i.time)) return { ok: false, error: "Enter the time as 24-hour time, like 08:00." };
  if (!Number.isInteger(i.capacity) || i.capacity < 1 || i.capacity > 500) return { ok: false, error: "Places per slot must be a whole number from 1 to 500." };
  if (i.weekdays.length === 0) return { ok: false, error: "Tick at least one day of the week." };
  if (i.from < i.today) return { ok: false, error: "The first date cannot be in the past." };
  if (i.to < i.from) return { ok: false, error: "The end date cannot be before the start date." };
  if (i.to > addDays(i.today, MAX_DAYS_AHEAD)) return { ok: false, error: `Devotees can only request dates up to ${MAX_DAYS_AHEAD} days ahead. Choose an earlier end date.` };

  const dates: string[] = [];
  for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    if (i.weekdays.includes(d.getUTCDay())) dates.push(iso(d));
  }
  if (dates.length === 0) return { ok: false, error: "No dates match those days of the week in that range." };
  if (dates.length > MAX_BULK_SLOTS) return { ok: false, error: `That would create ${dates.length} slots. Please create at most ${MAX_BULK_SLOTS} at a time.` };
  return { ok: true, dates };
}
