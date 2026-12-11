import { extractCookieValue } from './lease.ts';

export interface AccessJwtIdentity {
  name: string;
  email: string | null;
  /** Set for Access service tokens (the token's client id); absent for interactive users. */
  commonName?: string;
  /** Session expiry from the verified token, as an ISO timestamp. */
  expiresAt?: string;
}

interface AccessJwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface AccessJwtPayload {
  iss?: unknown;
  aud?: unknown;
  exp?: unknown;
  nbf?: unknown;
  email?: unknown;
  common_name?: unknown;
  name?: unknown;
  custom?: unknown;
}

interface AccessJwk extends JsonWebKey {
  kid?: string;
}

interface JwksCacheEntry {
  keys: AccessJwk[];
  expiresAt: number;
}

const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 60;
const jwksCache = new Map<string, JwksCacheEntry>();

export function clearAccessJwksCache(): void {
  jwksCache.clear();
}

function decodeBase64UrlToBytes(segment: string): Uint8Array<ArrayBuffer> {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const bytes = decodeBase64UrlToBytes(segment);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

function normalizeTeamDomain(raw?: string): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return '';
  return trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

async function fetchJwks(teamDomain: string, forceRefresh = false): Promise<AccessJwk[]> {
  const now = Date.now();
  if (!forceRefresh) {
    const cached = jwksCache.get(teamDomain);
    if (cached && cached.expiresAt > now) {
      return cached.keys;
    }
  }

  const certsUrl = `https://${teamDomain}/cdn-cgi/access/certs`;
  const res = await fetch(certsUrl, {
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) {
    throw new Error(`JWKS fetch failed with HTTP ${res.status}`);
  }

  const data = (await res.json()) as { keys?: unknown };
  const keys = Array.isArray(data?.keys) ? (data.keys as AccessJwk[]) : [];
  jwksCache.set(teamDomain, {
    keys,
    expiresAt: now + JWKS_CACHE_TTL_MS
  });
  return keys;
}

function pickValidName(candidate: unknown): string {
  if (typeof candidate !== 'string') return '';
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.toLowerCase() === 'visitor securitypass') return '';
  return trimmed;
}

function resolveDisplayName(payload: AccessJwtPayload): { name: string; email: string | null } {
  const customObj =
    payload.custom && typeof payload.custom === 'object'
      ? (payload.custom as Record<string, unknown>)
      : null;
  const resolvedName = pickValidName(payload.name) || pickValidName(customObj?.name);
  const rawEmail = typeof payload.email === 'string' ? payload.email.trim() : '';

  let displayName = 'Visitor';
  if (resolvedName) {
    displayName = resolvedName;
  } else if (rawEmail) {
    const prefix = rawEmail.split('@')[0]?.trim();
    if (prefix) {
      displayName = prefix;
    }
  }

  return {
    name: displayName,
    email: rawEmail || null
  };
}

export async function verifyAccessJwt(
  request: Request,
  env: { CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD?: string }
): Promise<AccessJwtIdentity | null> {
  const token =
    request.headers.get('Cf-Access-Jwt-Assertion')?.trim() ||
    extractCookieValue(request.headers.get('Cookie'), 'CF_Authorization')?.trim();
  const teamDomain = normalizeTeamDomain(env.CF_ACCESS_TEAM_DOMAIN);
  const expectedAud = env.CF_ACCESS_AUD?.trim() ?? '';

  if (!token || !teamDomain || !expectedAud) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    return null;
  }

  const [headerB64, payloadB64, signatureB64] = parts;

  let header: AccessJwtHeader;
  let payload: AccessJwtPayload;
  let signatureBytes: Uint8Array<ArrayBuffer>;
  try {
    header = decodeBase64UrlJson<AccessJwtHeader>(headerB64);
    payload = decodeBase64UrlJson<AccessJwtPayload>(payloadB64);
    signatureBytes = decodeBase64UrlToBytes(signatureB64);
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid.trim()) {
    return null;
  }

  const expectedIss = `https://${teamDomain}`;
  if (payload.iss !== expectedIss) {
    return null;
  }

  const audValid = Array.isArray(payload.aud)
    ? payload.aud.includes(expectedAud)
    : payload.aud === expectedAud;
  if (!audValid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return null;
  }
  if (payload.exp + CLOCK_SKEW_SECONDS <= nowSec) {
    return null;
  }
  if (
    typeof payload.nbf === 'number' &&
    Number.isFinite(payload.nbf) &&
    payload.nbf - CLOCK_SKEW_SECONDS > nowSec
  ) {
    return null;
  }

  try {
    let keys = await fetchJwks(teamDomain, false);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await fetchJwks(teamDomain, true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) {
      return null;
    }

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const verified = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signatureBytes,
      signingInput
    );
    if (!verified) {
      return null;
    }
  } catch {
    return null;
  }

  const identity: AccessJwtIdentity = resolveDisplayName(payload);
  if (typeof payload.common_name === 'string' && payload.common_name.trim()) {
    identity.commonName = payload.common_name.trim();
  }
  if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
    identity.expiresAt = new Date(payload.exp * 1000).toISOString();
  }
  return identity;
}
