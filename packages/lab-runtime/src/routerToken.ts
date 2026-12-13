export const ROUTER_TOKEN_HEADER = 'x-lab-router-token';
export const DEFAULT_ROUTER_JWKS_URL = 'https://lab.0trust.dev/.well-known/router-jwks.json';
export const DEFAULT_ROUTER_TOKEN_ISSUER = 'https://lab.0trust.dev';
export const MAX_ROUTER_TOKEN_TTL_SECONDS = 60;
const CLOCK_SKEW_SECONDS = 5;
const JWKS_CACHE_TTL_MS = 300_000;
const JWKS_REFRESH_COOLDOWN_MS = 10_000;

export interface RouterPublicJwk {
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
  kid: string;
  use?: string;
  alg?: string;
}

export interface RouterPrivateJwk extends RouterPublicJwk {
  d: string;
}

export interface RouterTokenVerifyResult {
  ok: boolean;
  method?: 'jwt' | 'legacy_secret';
  jti?: string;
  kid?: string;
}

interface JwksCacheEntry {
  keys: Map<string, CryptoKey>;
  fetchedAtMs: number;
  inFlight?: Promise<Map<string, CryptoKey>>;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();
const signingKeyCache = new Map<string, Promise<CryptoKey>>();
const jwksCache = new Map<string, JwksCacheEntry>();

export function clearRouterTokenCaches(): void {
  signingKeyCache.clear();
  jwksCache.clear();
}

function b64uEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64uDecode(input: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function decodeJsonSegment(segment: string): Record<string, unknown> | null {
  const bytes = b64uDecode(segment);
  if (!bytes) return null;
  try {
    const parsed = JSON.parse(textDecoder.decode(bytes));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function isPublicJwk(v: unknown): v is RouterPublicJwk {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const j = v as Record<string, unknown>;
  return (
    j.kty === 'EC' &&
    j.crv === 'P-256' &&
    typeof j.x === 'string' &&
    j.x.length > 0 &&
    typeof j.y === 'string' &&
    j.y.length > 0 &&
    typeof j.kid === 'string' &&
    j.kid.length > 0
  );
}

export function toPublicJwk(jwk: RouterPublicJwk): RouterPublicJwk {
  return {
    kty: 'EC',
    crv: 'P-256',
    x: jwk.x,
    y: jwk.y,
    kid: jwk.kid,
    use: 'sig',
    alg: 'ES256'
  };
}

function isPrivateJwk(v: unknown): v is RouterPrivateJwk {
  if (!isPublicJwk(v)) return false;
  const d = (v as unknown as Record<string, unknown>).d;
  return typeof d === 'string' && d.length > 0;
}

export function parseRouterSigningKeys(raw: string): {
  primary: RouterPrivateJwk;
  publicJwks: RouterPublicJwk[];
} {
  const parsed = JSON.parse(raw) as unknown;
  const items = Array.isArray(parsed) ? parsed : [parsed];
  if (items.length === 0) throw new Error('LAB_ROUTER_SIGNING_KEY array is empty');
  const keys: RouterPrivateJwk[] = [];
  for (const item of items) {
    if (!isPrivateJwk(item)) {
      throw new Error('Invalid EC P-256 private JWK in LAB_ROUTER_SIGNING_KEY');
    }
    keys.push(item);
  }
  return {
    primary: keys[0],
    publicJwks: keys.map(toPublicJwk)
  };
}

function importPrivateSigningKey(jwk: RouterPrivateJwk): Promise<CryptoKey> {
  const cacheKey = `${jwk.kid}:${jwk.x}:${jwk.y}`;
  let cached = signingKeyCache.get(cacheKey);
  if (!cached) {
    cached = crypto.subtle.importKey(
      'jwk',
      { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d },
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign']
    );
    signingKeyCache.set(cacheKey, cached);
  }
  return cached;
}

export async function signRouterToken(options: {
  signingKeyRaw: string;
  aud: string;
  iss?: string;
  ttlSeconds?: number;
  nowMs?: number;
  jti?: string;
}): Promise<string> {
  const { primary } = parseRouterSigningKeys(options.signingKeyRaw);
  const key = await importPrivateSigningKey(primary);
  const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const ttl = Math.max(1, Math.min(MAX_ROUTER_TOKEN_TTL_SECONDS, Math.floor(options.ttlSeconds ?? MAX_ROUTER_TOKEN_TTL_SECONDS)));
  const header = { alg: 'ES256', typ: 'JWT', kid: primary.kid };
  const payload = {
    iss: options.iss ?? DEFAULT_ROUTER_TOKEN_ISSUER,
    aud: options.aud,
    iat: nowSec,
    exp: nowSec + ttl,
    jti: options.jti ?? crypto.randomUUID()
  };
  const signingInput = `${b64uEncode(textEncoder.encode(JSON.stringify(header)))}.${b64uEncode(textEncoder.encode(JSON.stringify(payload)))}`;
  const sigBuf = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    textEncoder.encode(signingInput)
  );
  return `${signingInput}.${b64uEncode(new Uint8Array(sigBuf))}`;
}

async function fetchJwksKeys(
  jwksUrl: string,
  fetchImpl: typeof fetch,
  nowMs: number,
  forceRefresh: boolean
): Promise<Map<string, CryptoKey>> {
  const existing = jwksCache.get(jwksUrl);
  if (existing && !forceRefresh && nowMs - existing.fetchedAtMs < JWKS_CACHE_TTL_MS) {
    return existing.keys;
  }
  if (existing && forceRefresh && nowMs - existing.fetchedAtMs < JWKS_REFRESH_COOLDOWN_MS) {
    return existing.keys;
  }
  if (existing?.inFlight) {
    return existing.inFlight;
  }

  const load = (async () => {
    const res = await fetchImpl(jwksUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) throw new Error(`JWKS HTTP ${res.status}`);
    const body = (await res.json()) as { keys?: unknown };
    const list = Array.isArray(body?.keys) ? body.keys : [];
    const keys = new Map<string, CryptoKey>();
    for (const rawJwk of list) {
      if (!isPublicJwk(rawJwk)) continue;
      if (rawJwk.alg && rawJwk.alg !== 'ES256') continue;
      if (rawJwk.use && rawJwk.use !== 'sig') continue;
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        { kty: 'EC', crv: 'P-256', x: rawJwk.x, y: rawJwk.y },
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify']
      );
      keys.set(rawJwk.kid, cryptoKey);
    }
    jwksCache.set(jwksUrl, { keys, fetchedAtMs: nowMs });
    return keys;
  })();

  jwksCache.set(jwksUrl, {
    keys: existing?.keys ?? new Map(),
    fetchedAtMs: existing?.fetchedAtMs ?? 0,
    inFlight: load
  });
  try {
    return await load;
  } catch (err) {
    if (existing?.keys.size) {
      jwksCache.set(jwksUrl, { keys: existing.keys, fetchedAtMs: existing.fetchedAtMs });
      return existing.keys;
    }
    jwksCache.delete(jwksUrl);
    throw err;
  }
}

export async function verifyRouterToken(options: {
  token: string | null | undefined;
  labSlug: string;
  jwksUrl?: string;
  expectedIssuer?: string;
  fetchImpl?: typeof fetch;
  nowMs?: number;
}): Promise<RouterTokenVerifyResult> {
  const token = options.token?.trim();
  if (!token) return { ok: false };
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false };
  const [headerSeg, payloadSeg, sigSeg] = parts;

  const header = decodeJsonSegment(headerSeg);
  const payload = decodeJsonSegment(payloadSeg);
  const sigBytes = b64uDecode(sigSeg);
  if (!header || !payload || !sigBytes || sigBytes.length !== 64) {
    return { ok: false };
  }
  if (header.alg !== 'ES256' || typeof header.kid !== 'string' || !header.kid) {
    return { ok: false };
  }

  const expectedIssuer = options.expectedIssuer ?? DEFAULT_ROUTER_TOKEN_ISSUER;
  const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const iat = payload.iat;
  const exp = payload.exp;
  const jti = payload.jti;
  if (
    payload.iss !== expectedIssuer ||
    payload.aud !== options.labSlug ||
    typeof iat !== 'number' ||
    typeof exp !== 'number' ||
    !Number.isInteger(iat) ||
    !Number.isInteger(exp) ||
    exp <= iat ||
    exp - iat > MAX_ROUTER_TOKEN_TTL_SECONDS ||
    nowSec < iat - CLOCK_SKEW_SECONDS ||
    nowSec >= exp + CLOCK_SKEW_SECONDS ||
    typeof jti !== 'string' ||
    jti.length === 0
  ) {
    return { ok: false };
  }

  const jwksUrl = options.jwksUrl ?? DEFAULT_ROUTER_JWKS_URL;
  if (!jwksUrl || jwksUrl === 'off') return { ok: false };
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowMs = options.nowMs ?? Date.now();

  let keys: Map<string, CryptoKey>;
  try {
    keys = await fetchJwksKeys(jwksUrl, fetchImpl, nowMs, false);
    if (!keys.has(header.kid)) {
      keys = await fetchJwksKeys(jwksUrl, fetchImpl, nowMs, true);
    }
  } catch {
    return { ok: false };
  }

  const key = keys.get(header.kid);
  if (!key) return { ok: false };

  const valid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    sigBytes,
    textEncoder.encode(`${headerSeg}.${payloadSeg}`)
  );
  return valid ? { ok: true, method: 'jwt', jti, kid: header.kid } : { ok: false };
}

export async function constantTimeSecretEqual(
  provided: string | null | undefined,
  expected: string | undefined
): Promise<boolean> {
  if (!provided || !expected) return false;
  const [aBuf, bBuf] = await Promise.all([
    crypto.subtle.digest('SHA-256', textEncoder.encode(provided)),
    crypto.subtle.digest('SHA-256', textEncoder.encode(expected))
  ]);
  const a = new Uint8Array(aBuf);
  const b = new Uint8Array(bBuf);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function verifyRouterAuth(options: {
  headers: Headers | { get(name: string): string | null | undefined };
  labSlug: string;
  expectedSecret?: string;
  jwksUrl?: string;
  expectedIssuer?: string;
  fetchImpl?: typeof fetch;
  nowMs?: number;
  allowLegacySecret?: boolean;
}): Promise<RouterTokenVerifyResult> {
  const token = options.headers.get(ROUTER_TOKEN_HEADER);
  if (token) {
    const jwtResult = await verifyRouterToken({
      token,
      labSlug: options.labSlug,
      jwksUrl: options.jwksUrl,
      expectedIssuer: options.expectedIssuer,
      fetchImpl: options.fetchImpl,
      nowMs: options.nowMs
    });
    if (jwtResult.ok) return jwtResult;
  }

  if (options.allowLegacySecret !== false) {
    const legacy = options.headers.get('x-lab-router-secret');
    if (await constantTimeSecretEqual(legacy, options.expectedSecret)) {
      return { ok: true, method: 'legacy_secret' };
    }
  }

  return { ok: false };
}
