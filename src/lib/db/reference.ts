import crypto from "crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a collision-resistant application reference number (e.g., OSN-2026-K9M4P2).
 */
export function generateReferenceNumber(year = 2026): string {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    const byte = bytes[i] ?? 0;
    suffix += ALPHABET[byte % ALPHABET.length];
  }
  return `OSN-${year}-${suffix}`;
}
