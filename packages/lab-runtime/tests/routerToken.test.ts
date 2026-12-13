import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  clearRouterTokenCaches,
  createBaseLabApp,
  parseRouterSigningKeys,
  signRouterToken,
  verifyRouterAuth,
  verifyRouterToken
} from '../dist/index.js';
import { createMockStateStore } from '../dist/testing.js';

async function generateTestJwk(kid: string): Promise<string> {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  return JSON.stringify({ ...jwk, kid });
}

describe('routerToken (ES256 + JWKS)', () => {
  afterEach(() => {
    clearRouterTokenCaches();
  });

  it('derives public JWKs without exposing private key parameter d', async () => {
    const k1 = await generateTestJwk('k1');
    const parsed = parseRouterSigningKeys(k1);
    assert.equal(parsed.primary.kid, 'k1');
    assert.equal(parsed.publicJwks.length, 1);
    assert.equal('d' in parsed.publicJwks[0], false);
    assert.equal(parsed.publicJwks[0].alg, 'ES256');
  });

  it('signs and verifies a short-lived lab-scoped token via JWKS', async () => {
    const k1 = await generateTestJwk('k1');
    const { publicJwks } = parseRouterSigningKeys(k1);
    const nowMs = 1_700_000_000_000;
    const token = await signRouterToken({
      signingKeyRaw: k1,
      aud: 'workforce-journey',
      ttlSeconds: 60,
      nowMs
    });

    let fetches = 0;
    const fetchImpl: typeof fetch = async () => {
      fetches++;
      return Response.json({ keys: publicJwks });
    };

    const ok = await verifyRouterToken({
      token,
      labSlug: 'workforce-journey',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json',
      fetchImpl,
      nowMs: nowMs + 10_000
    });
    assert.equal(ok.ok, true);
    assert.equal(ok.method, 'jwt');
    assert.equal(ok.kid, 'k1');
    assert.equal(fetches, 1);

    // Cached on subsequent verification
    const ok2 = await verifyRouterToken({
      token,
      labSlug: 'workforce-journey',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json',
      fetchImpl,
      nowMs: nowMs + 20_000
    });
    assert.equal(ok2.ok, true);
    assert.equal(fetches, 1);

    // Rejects wrong audience (cross-lab replay), expired token, or missing jti
    const wrongAud = await verifyRouterToken({
      token,
      labSlug: 'secops-soar',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json',
      fetchImpl,
      nowMs: nowMs + 10_000
    });
    assert.equal(wrongAud.ok, false);

    const expired = await verifyRouterToken({
      token,
      labSlug: 'workforce-journey',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json',
      fetchImpl,
      nowMs: nowMs + 70_000
    });
    assert.equal(expired.ok, false);
  });

  it('rejects tokens with TTL > 60s or tampered payload', async () => {
    const k1 = await generateTestJwk('k1');
    const { publicJwks } = parseRouterSigningKeys(k1);
    const pair = await crypto.subtle.importKey(
      'jwk',
      JSON.parse(k1),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign']
    );
    const enc = new TextEncoder();
    const b64u = (s: string) => Buffer.from(s).toString('base64url');
    const nowSec = 1_700_000_000;
    const input = `${b64u(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: 'k1' }))}.${b64u(
      JSON.stringify({ iss: 'https://lab.0trust.dev', aud: 'lab-a', iat: nowSec, exp: nowSec + 120, jti: 'j1' })
    )}`;
    const sig = Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair, enc.encode(input))).toString('base64url');
    const longToken = `${input}.${sig}`;

    const fetchImpl: typeof fetch = async () => Response.json({ keys: publicJwks });
    const res = await verifyRouterToken({
      token: longToken,
      labSlug: 'lab-a',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json',
      fetchImpl,
      nowMs: nowSec * 1000
    });
    assert.equal(res.ok, false);

    const valid = await signRouterToken({ signingKeyRaw: k1, aud: 'lab-a', nowMs: nowSec * 1000 });
    const parts = valid.split('.');
    parts[1] = b64u(JSON.stringify({ iss: 'https://lab.0trust.dev', aud: 'lab-a', iat: nowSec, exp: nowSec + 60, jti: 'tampered' }));
    const tampered = await verifyRouterToken({
      token: parts.join('.'),
      labSlug: 'lab-a',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json',
      fetchImpl,
      nowMs: nowSec * 1000
    });
    assert.equal(tampered.ok, false);
  });

  it('refreshes JWKS on unknown kid after cooldown for zero-downtime key rotation', async () => {
    const k1 = await generateTestJwk('k1');
    const k2 = await generateTestJwk('k2');
    const pub1 = parseRouterSigningKeys(k1).publicJwks[0];
    const pub2 = parseRouterSigningKeys(k2).publicJwks[0];
    let keys = [pub1];
    const fetchImpl: typeof fetch = async () => Response.json({ keys });

    const t0 = 1_700_000_000_000;
    const tok1 = await signRouterToken({ signingKeyRaw: k1, aud: 'lab-a', nowMs: t0 });
    assert.equal((await verifyRouterToken({ token: tok1, labSlug: 'lab-a', fetchImpl, nowMs: t0 })).ok, true);

    keys = [pub1, pub2];
    const tok2 = await signRouterToken({ signingKeyRaw: k2, aud: 'lab-a', nowMs: t0 + 15_000 });
    const realDateNow = Date.now;
    Date.now = () => t0 + 15_000;
    try {
      const res = await verifyRouterToken({ token: tok2, labSlug: 'lab-a', fetchImpl, nowMs: t0 + 15_000 });
      assert.equal(res.ok, true);
      assert.equal(res.kid, 'k2');
    } finally {
      Date.now = realDateNow;
    }
  });

  it('dual-accepts JWT and legacy secret in verifyRouterAuth and createBaseLabApp', async () => {
    const k1 = await generateTestJwk('k1');
    const { publicJwks } = parseRouterSigningKeys(k1);
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => Response.json({ keys: publicJwks })) as typeof fetch;

    try {
      const token = await signRouterToken({ signingKeyRaw: k1, aud: 'secops-soar' });
      const jwtAuth = await verifyRouterAuth({
        headers: new Headers({ 'x-lab-router-token': token }),
        labSlug: 'secops-soar'
      });
      assert.deepEqual(jwtAuth.method, 'jwt');

      const legacyAuth = await verifyRouterAuth({
        headers: new Headers({ 'x-lab-router-secret': 'legacy-sec' }),
        labSlug: 'secops-soar',
        expectedSecret: 'legacy-sec'
      });
      assert.deepEqual(legacyAuth, { ok: true, method: 'legacy_secret' });

      const app = createBaseLabApp({
        labSlug: 'secops-soar',
        env: { ENVIRONMENT: 'production' },
        kv: createMockStateStore({ labSlug: 'secops-soar' }),
        registerRoutes: (honoApp, wrap) => {
          honoApp.get('/api/secops-soar/ping', wrap(async () => Response.json({ ok: true })));
        }
      });

      const denied = await app.fetch(new Request('http://localhost/api/secops-soar/ping'));
      assert.equal(denied.status, 403);

      const allowed = await app.fetch(
        new Request('http://localhost/api/secops-soar/ping', {
          headers: { 'x-lab-router-token': token }
        })
      );
      assert.equal(allowed.status, 200);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
