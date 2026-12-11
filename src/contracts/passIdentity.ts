/** Helpers that turn the verified sign-in identity into a friendly welcome. Pure, so they are unit tested. */

export interface PassIdentity {
  /** Name from the verified token. The router falls back to the email local part, or "Visitor". */
  name?: string | null;
  /** Pass expiry as an ISO timestamp, when the router provides it. */
  expiresAt?: string | null;
}

const GENERIC_NAMES = new Set(['visitor', 'guest', 'user', 'admin', 'info', 'hello', 'contact', 'support', 'noreply']);

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/**
 * Friendly first name, or null when nothing trustworthy is available.
 * Never returns an email address: anything containing "@" is reduced to its local part first.
 */
export function firstNameFrom(name: string | null | undefined): string | null {
  if (!name) return null;
  const local = name.includes('@') ? name.split('@')[0] : name;
  // "Alice Tan" -> Alice, "alice.tan+lab" -> alice, "a_b99" -> a
  const token = local.trim().split(/[\s._+\-\d]+/).find((t) => t.length > 0);
  if (!token) return null;
  if (!/^[\p{L}'’]+$/u.test(token)) return null;
  if (token.length < 2 || token.length > 24) return null;
  if (GENERIC_NAMES.has(token.toLowerCase())) return null;
  return capitalise(token);
}

/** Single uppercase initial for the avatar, "G" (guest) when there is no usable name. */
export function initialFrom(name: string | null | undefined): string {
  const first = firstNameFrom(name);
  return first ? first.charAt(0).toUpperCase() : 'G';
}

/** "11h 42m left", "42m left", "Under 1m left"; null once expired. */
export function timeLeftLabel(expiresAt: string | null | undefined, now: number = Date.now()): string | null {
  if (!expiresAt) return null;
  const end = Date.parse(expiresAt);
  if (Number.isNaN(end)) return null;
  const ms = end - now;
  if (ms <= 0) return null;
  const totalMin = Math.floor(ms / 60_000);
  if (totalMin < 1) return 'Under 1m left';
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

/** True when an expiry is known and already in the past. */
export function isPassExpired(expiresAt: string | null | undefined, now: number = Date.now()): boolean {
  if (!expiresAt) return false;
  const end = Date.parse(expiresAt);
  return !Number.isNaN(end) && end <= now;
}
