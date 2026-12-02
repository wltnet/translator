import { createHash, timingSafeEqual } from "node:crypto";

function hash(text: string) {
  return createHash("sha256").update(text).digest();
}

// Only import this file from server code: it uses the secret password.
export function isCorrectPassword(sent: string | null) {
  const expected = process.env.APP_PASSWORD;
  if (!expected || !sent) return false; // No password set means nobody gets in.

  // The browser encodes the password, so we encode ours the same way.
  return timingSafeEqual(hash(sent), hash(encodeURIComponent(expected)));
}
