import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  FirestoreStateStore,
  MemoryStateStore,
  buildKvDocId,
  createBaseLabApp,
  getGcpAccessToken,
  isAllowedForwardedHost,
  onRequest,
  parseHardenedJsonRequest,
  redactAuthHeader,
  redactSensitiveStrings,
  resolvePublicOrigin,
  resolveServiceName,
  resolveVerifiedUserFromHeaders,
  sanitizeErrorMessage,
  shouldUseFirestore,
  verifyRouterSecret
} from '../dist/index.js';
import {
  assertFailClosedRouterSecret,
  assertHardenedJsonEndpoint,
  createMockStateStore,
  withCapturedOtlpFetch
} from '../dist/testing.js';

describe('@c2pig/lab-runtime', () => {
  const origEnv = process.env.ENVIRONMENT;
  const origKService = process.env.K_SERVICE;
  const origFetch = globalThis.fetch;

  afterEach(() => {
    if (origEnv === undefined) delete process.env.ENVIRONMENT;
    else process.env.ENVIRONMENT = origEnv;
    if (origKService === undefined) delete process.env.K_SERVICE;
    else process.env.K_SERVICE = origKService;
    globalThis.fetch = origFetch;
  });

  it('verifies X-Lab-Router-Secret in constant time and enforces fail-closed /api/* via createBaseLabApp', async () => {
    assert.equal(verifyRouterSecret('abc', 'abc'), true);
    assert.equal(verifyRouterSecret('abc', 'abd'), false);
    assert.equal(verifyRouterSecret('abc', 'abcd'), false);
    assert.equal(verifyRouterSecret(null, 'abc'), false);

    await assertFailClosedRouterSecret({
      createApp: ({ env, kv }) =>
        createBaseLabApp({
          labSlug: 'secops-soar',
          env,
          stateStore: kv,
          registerRoutes: (app, wrap) => {
            app.post('/api/secops-soar/ingest', wrap(async () => Response.json({ ok: true })));
          }
        }),
      apiPath: '/api/secops-soar/ingest',
      method: 'POST',
      body: JSON.stringify({ session_id: 's1' }),
      headers: { 'Content-Type': 'application/json' },
      labSlug: 'secops-soar'
    });
  });

  it('enforces fail-closed /api/* when K_SERVICE is set even if ENVIRONMENT=development', async () => {
    process.env.K_SERVICE = 'zerotrust-lab-secops-soar';
    const app = createBaseLabApp({
      labSlug: 'secops-soar',
      env: { ENVIRONMENT: 'development' },
      kv: createMockStateStore({ labSlug: 'secops-soar' }),
      registerRoutes: (honoApp, wrap) => {
        honoApp.get('/api/secops-soar/ping', wrap(async () => Response.json({ ok: true })));
      }
    });

    const health = await app.fetch(new Request('http://localhost/healthz'));
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, lab: 'secops-soar' });

    const res = await app.fetch(new Request('http://localhost/api/secops-soar/ping'));
    assert.equal(res.status, 403);
  });

  it('extracts X-Verified-User-* headers and ignores legacy X-Campus-User-* headers', () => {
    const both = new Headers({
      'X-Verified-User-Name': 'Alice Verified',
      'X-Verified-User-Email': 'alice@example.com',
      'X-Campus-User-Name': 'Legacy Alice',
      'X-Campus-User-Email': 'legacy@example.com'
    });
    assert.deepEqual(resolveVerifiedUserFromHeaders(both), {
      name: 'Alice Verified',
      email: 'alice@example.com'
    });

    const legacyOnly = new Headers({
      'X-Campus-User-Name': 'Legacy Bob',
      'X-Campus-User-Email': 'bob@example.com'
    });
    assert.deepEqual(resolveVerifiedUserFromHeaders(legacyOnly), {
      name: null,
      email: null
    });

    assert.deepEqual(resolveVerifiedUserFromHeaders(new Headers()), {
      name: null,
      email: null
    });
  });

  it('MemoryStateStore & FirestoreStateStore preserve TTL, LRU eviction, and collection scoping', async () => {
    let now = 1000;
    const kv = new MemoryStateStore({
      labSlug: 'secops-soar',
      nowFn: () => now,
      maxEntries: 2
    });
    assert.equal(buildKvDocId('secops-soar', 'a:b'), 'secops-soar:a%3Ab');

    await kv.put('k1', 'v1', { expirationTtl: 1 });
    await kv.put('k2', 'v2', { expirationTtl: 60 });
    now = 2500;
    await kv.put('k3', 'v3', { expirationTtl: 60 });
    assert.equal(await kv.get('k1'), null);
    assert.equal(await kv.get('k2'), 'v2');
    assert.equal(await kv.get('k3'), 'v3');

    await kv.put('k4', 'v4', { expirationTtl: 60 });
    assert.equal(await kv.get('k2'), null);

    const fsStore = new FirestoreStateStore({
      labSlug: 'secops-soar',
      nowFn: () => 5000,
      collectionRef: {
        doc: () => ({
          get: async () => ({
            exists: true,
            data: () => ({
              value: 'live-val',
              expireAt: { toMillis: () => 10_000 },
              updatedAt: { toMillis: () => 4000 },
              labSlug: 'secops-soar'
            })
          }),
          set: async () => {},
          delete: async () => {}
        })
      }
    });
    assert.equal(await fsStore.get('k'), 'live-val');
    assert.equal(shouldUseFirestore({ KV_BACKEND: 'memory', K_SERVICE: 'svc' }), false);
    assert.equal(shouldUseFirestore({ K_SERVICE: 'svc' }), true);
  });

  it('resolvePublicOrigin prevents Host Header Injection in production', () => {
    process.env.ENVIRONMENT = 'development';
    delete process.env.K_SERVICE;
    assert.equal(isAllowedForwardedHost('localhost:5181'), true);

    process.env.ENVIRONMENT = 'production';
    assert.equal(isAllowedForwardedHost('localhost:5181'), false);
    assert.equal(isAllowedForwardedHost('lab.0trust.dev'), true);

    const req = new Request('https://internal.run.app/api/test', {
      headers: { 'x-forwarded-host': 'evil.example.com', 'x-forwarded-proto': 'https' }
    });
    assert.equal(resolvePublicOrigin(req), 'https://internal.run.app');
  });

  it('middleware redacts secrets, injects _telemetry, and exports OTLP traces + logs', async () => {
    assert.equal(resolveServiceName({ LAB_SLUG: 'secops-soar' }), 'zerotrust-lab-secops-soar');
    assert.equal(redactAuthHeader('Bearer sk_live_abc123').redacted, 'Bearer ***REDACTED***');
    assert.equal(
      redactSensitiveStrings('token=my_secret_value_123').redacted,
      'token=***REDACTED***'
    );
    assert.equal(
      redactSensitiveStrings('denied for visitor.name+x@gmail.com and jordan.lee@fincore.example').redacted,
      'denied for ***EMAIL_REDACTED*** and jordan.lee@fincore.example'
    );
    assert.equal(
      sanitizeErrorMessage(new Error('Authorization: Bearer super_secret_token')),
      'Authorization: Bearer ***REDACTED***'
    );

    await withCapturedOtlpFetch(async (calls) => {
      const waits: Promise<unknown>[] = [];
      const res = await onRequest({
        request: new Request('https://lab.0trust.dev/api/secops-soar/ingest?token=leak999', {
          method: 'POST',
          headers: { Authorization: 'Bearer raw_secret_tok' }
        }),
        env: {
          ENVIRONMENT: 'production',
          LAB_SLUG: 'secops-soar',
          OTLP_ENDPOINT: 'https://otlp.example.com/otlp',
          OTLP_AUTH_HEADER: 'Basic dGVzdDp0b2s='
        },
        next: async () => Response.json({ ingested: true }),
        waitUntil: (p) => waits.push(p)
      });
      await Promise.all(waits);

      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        ingested: boolean;
        _telemetry: { redaction_applied: boolean };
      };
      assert.equal(body.ingested, true);
      assert.equal(body._telemetry.redaction_applied, true);
      assert.equal(calls.length, 2);
      const serialized = JSON.stringify(calls);
      assert.ok(!serialized.includes('leak999'));
      assert.ok(!serialized.includes('raw_secret_tok'));
    });
  });

  it('getGcpAccessToken resolves env override and metadata token safely', async () => {
    assert.equal(await getGcpAccessToken({ GCP_ACCESS_TOKEN: '  ya29.override  ' }), 'ya29.override');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ access_token: 'ya29.metadata' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })) as typeof fetch;
    assert.equal(await getGcpAccessToken({}), 'ya29.metadata');

    globalThis.fetch = (async () => {
      throw new Error('no metadata server');
    }) as typeof fetch;
    assert.equal(await getGcpAccessToken({}), null);
  });

  it('assertHardenedJsonEndpoint validates 413/400 Layer-1 guards', async () => {
    await assertHardenedJsonEndpoint({
      handler: async (req) => {
        const parsed = await parseHardenedJsonRequest(req);
        if (!parsed.ok) return parsed.response;
        return Response.json({ sessionId: parsed.sessionId });
      }
    });
  });
});
