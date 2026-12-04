const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// Kept in the server's memory, so restarting the server resets them.
let failures = 0;
let firstFailureAt = 0;

export function isLockedOut() {
  if (Date.now() - firstFailureAt > WINDOW_MS) failures = 0;
  return failures >= MAX_FAILURES;
}

export function recordFailure() {
  if (failures === 0) firstFailureAt = Date.now();
  failures++;
}
