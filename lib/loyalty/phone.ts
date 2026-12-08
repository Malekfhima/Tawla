import { createHmac } from "node:crypto";

/**
 * Normalizes a phone number to `+<digits>` (or `<digits>` when no country
 * prefix was given). Spaces, dashes, dots and parentheses are ignored; `00`
 * international prefixes become `+`. Returns null when unusable.
 */
export function normalizePhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s.\-()]/g, "");
  if (cleaned.length === 0) return null;

  const hasPlus = cleaned.startsWith("+");
  let digits = cleaned.replace(/^\+/, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  if (!/^\d{8,15}$/.test(digits)) return null;

  return hasPlus ? `+${digits}` : digits;
}

/**
 * Hashed identifier stored in loyalty_accounts: HMAC-SHA256 of the normalized
 * number with a server-only pepper. The raw number never reaches the database,
 * and without the pepper the hash cannot be brute-forced from a dump.
 */
export function hashPhone(normalizedPhone: string, pepper: string): string {
  return createHmac("sha256", pepper).update(normalizedPhone, "utf8").digest("hex");
}

/** Normalizes then hashes; staff must use the same form the guest typed. */
export function hashPhoneInput(raw: string, pepper: string): string | null {
  const normalized = normalizePhone(raw);
  if (!normalized) return null;
  return hashPhone(normalized, pepper);
}
