// Limits failed password attempts per email and client IP, as the bakul-fullstack CMS does:
// 5 failures in a minute, then the pair is blocked until the oldest failure is a minute old.
// Kept in memory, so it resets on restart; center-cms runs as one instance.

const WINDOW_MS = 60_000;
const MAX_FAILURES = 5;

const failures = new Map<string, number[]>();

/** Client IP behind Caddy: the first address in X-Forwarded-For, or a fixed label when none is sent. */
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

export const limitKey = (email: string, ip: string) => `${email.trim().toLowerCase()}|${ip}`;

/** Seconds to wait before this key may try again, or 0 when it may try now. */
export function blockedFor(key: string): number {
  const recent = (failures.get(key) ?? []).filter((t) => Date.now() - t < WINDOW_MS);
  failures.set(key, recent);
  if (recent.length < MAX_FAILURES) return 0;
  return Math.ceil((recent[0] + WINDOW_MS - Date.now()) / 1000);
}

export function recordFailure(key: string) {
  failures.set(key, [...(failures.get(key) ?? []), Date.now()]);
}

export function clearFailures(key: string) {
  failures.delete(key);
}
