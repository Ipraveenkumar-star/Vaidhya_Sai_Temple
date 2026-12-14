/**
 * Turns whatever a devotee types into ONE standard form, "+" and digits only (for example +919876543210).
 * The same function is used when booking and when checking status, so the two always match.
 * Returns null when it is not a plausible phone number.
 *  - 10 digits (98765 43210)          -> Indian mobile, +91 added
 *  - 0 + 10 digits                     -> +91 added
 *  - 91 + 10 digits, or +91 …          -> must be a valid Indian mobile (starts with 6-9)
 *  - +<country code> …                 -> any other country, 8 to 15 digits
 */
export function normalizePhone(input: string): string | null {
  let s = input.trim().replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(s)) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);

  const hasPlus = s.startsWith("+");
  let digits = hasPlus ? s.slice(1) : s;

  if (!hasPlus) {
    if (digits.length === 10) digits = "91" + digits;
    else if (digits.length === 11 && digits.startsWith("0")) digits = "91" + digits.slice(1);
    else if (!(digits.length === 12 && digits.startsWith("91"))) return null;
  }

  if (digits.startsWith("91")) {
    if (!/^91[6-9]\d{9}$/.test(digits)) return null;
  } else if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return null;
  }
  return "+" + digits;
}

/** Last 4 digits only, for showing a number without revealing it ("•••• 3210"). */
export function maskPhone(phone: string): string {
  return phone.length >= 4 ? `•••• ${phone.slice(-4)}` : "••••";
}

/** For wa.me links: digits only, no plus. */
export function whatsappDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}
