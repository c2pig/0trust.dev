import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Register lightweight in-process stubs for external packages not installed in hub repo
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier === '@google-cloud/firestore' ||
      specifier === 'hono' ||
      specifier === '../functions/api/_middleware'
    ) {
      return {
        shortCircuit: true,
        url: `stub://${encodeURIComponent(specifier)}`
      };
    }
    if (specifier === './kvAdapter' && context.parentURL) {
      return nextResolve('./kvAdapter.ts', context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'stub://%40google-cloud%2Ffirestore') {
      return {
        shortCircuit: true,
        format: 'module',
        source: `
          export class Timestamp {
            constructor(ms) { this._ms = ms; }
            static fromMillis(ms) { return new Timestamp(ms); }
            toMillis() { return this._ms; }
          }
          export class Firestore {
            collection() { return { doc() { return { get: async () => ({ exists: false, data: () => undefined }), set: async () => {}, delete: async () => {} }; } }; }
          }
        `
      };
    }
    if (url === 'stub://hono') {
      return {
        shortCircuit: true,
        format: 'module',
        source: `
          export class Hono {
            constructor() {
              this.middlewares = [];
              this.routes = [];
            }
            use(pattern, fn) { this.middlewares.push({ pattern, fn }); }
            get(path, fn) { this.routes.push({ method: 'GET', path, fn }); }
            post(path, fn) { this.routes.push({ method: 'POST', path, fn }); }
            async fetch(request) {
              const url = new URL(request.url);
              const ctx = {
                req: {
                  raw: request,
                  header: (name) => request.headers.get(name) ?? undefined
                },
                json: (body, status = 200) => new Response(JSON.stringify(body), {
                  status,
                  headers: { 'Content-Type': 'application/json' }
                })
              };
              const matchingMiddlewares = this.middlewares.filter((m) =>
                m.pattern === '/api/*' ? url.pathname.startsWith('/api/') : url.pathname === m.pattern
              );
              const route = this.routes.find((r) => r.method === request.method && r.path === url.pathname);
              let idx = 0;
              let finalRes;
              const runNext = async () => {
                if (idx < matchingMiddlewares.length) {
                  const mw = matchingMiddlewares[idx++];
                  const res = await mw.fn(ctx, runNext);
                  if (res instanceof Response) finalRes = res;
                  return finalRes;
                }
                if (route) {
                  finalRes = await route.fn(ctx);
                  return finalRes;
                }
                finalRes = new Response('Not Found', { status: 404 });
                return finalRes;
              };
              return await runNext();
            }
          }
        `
      };
    }
    if (url === 'stub://..%2Ffunctions%2Fapi%2F_middleware') {
      return {
        shortCircuit: true,
        format: 'module',
        source: `
          export async function onRequest({ next, waitUntil }) {
            if (typeof waitUntil === 'function') {
              waitUntil(Promise.resolve());
            }
            return await next();
          }
        `
      };
    }
    return nextLoad(url, context);
  }
});

const { isAllowedForwardedHost, resolvePublicOrigin } = await import('./origin.ts');
const { FirestoreKvAdapter, MemoryKvAdapter } = await import('./kvAdapter.ts');
const { verifyRouterSecret, createBaseLabApp } = await import('./runtime.ts');

describe('templates/lab-runtime/origin.ts', () => {
  const origEnv = process.env.ENVIRONMENT;
  const origKService = process.env.K_SERVICE;

  afterEach(() => {
    if (origEnv === undefined) delete process.env.ENVIRONMENT;
    else process.env.ENVIRONMENT = origEnv;
    if (origKService === undefined) delete process.env.K_SERVICE;
    else process.env.K_SERVICE = origKService;
  });

  it('allows localhost and 127.0.0.1 in non-production', () => {
    process.env.ENVIRONMENT = 'development';
    delete process.env.K_SERVICE;
    assert.equal(isAllowedForwardedHost('localhost:8080'), true);
    assert.equal(isAllowedForwardedHost('127.0.0.1:5173'), true);
  });

  it('rejects localhost and 127.0.0.1 in production or Cloud Run (K_SERVICE) and falls back to request.url origin', () => {
    process.env.ENVIRONMENT = 'production';
    delete process.env.K_SERVICE;
    assert.equal(isAllowedForwardedHost('localhost:8080'), false);
    assert.equal(isAllowedForwardedHost('127.0.0.1:8080'), false);
    assert.equal(isAllowedForwardedHost('lab.0trust.dev'), true);

    const req = new Request('https://internal.run.app/api/test', {
      headers: { 'x-forwarded-host': 'localhost:8080', 'x-forwarded-proto': 'http' }
    });
    assert.equal(resolvePublicOrigin(req), 'https://internal.run.app');

    process.env.ENVIRONMENT = 'development';
    process.env.K_SERVICE = 'lab-svc';
    assert.equal(isAllowedForwardedHost('localhost:8080'), false);
    assert.equal(resolvePublicOrigin(req), 'https://internal.run.app');
  });
});

describe('templates/lab-runtime/kvAdapter.ts', () => {
  it('handles non-Timestamp expireAt defensively in FirestoreKvAdapter.get', async () => {
    const adapter = new FirestoreKvAdapter({
      labSlug: 'test-lab',
      nowFn: () => 1000,
      collectionRef: {
        doc: () => ({
          get: async () => ({
            exists: true,
            data: () => ({
              value: 'ok-val',
              expireAt: { notToMillis: true } as any,
              updatedAt: { toMillis: () => 500 },
              labSlug: 'test-lab'
            })
          }),
          set: async () => {},
          delete: async () => {}
        })
      }
    });

    assert.equal(await adapter.get('k1'), 'ok-val');
  });

  it('evicts expired and oldest entries when MemoryKvAdapter reaches maxEntries', async () => {
    let now = 1000;
    const kv = new MemoryKvAdapter({
      labSlug: 'test-lab',
      nowFn: () => now,
      maxEntries: 2
    });

    await kv.put('k1', 'v1', { expirationTtl: 1 });
    await kv.put('k2', 'v2', { expirationTtl: 60 });
    now = 2500; // k1 is now expired

    await kv.put('k3', 'v3', { expirationTtl: 60 });
    assert.equal(await kv.get('k1'), null);
    assert.equal(await kv.get('k2'), 'v2');
    assert.equal(await kv.get('k3'), 'v3');

    // Exceed maxEntries with non-expired entries -> oldest (k2) evicted
    await kv.put('k4', 'v4', { expirationTtl: 60 });
    assert.equal(await kv.get('k2'), null);
    assert.equal(await kv.get('k3'), 'v3');
    assert.equal(await kv.get('k4'), 'v4');
  });
});

describe('templates/lab-runtime/runtime.ts', () => {
  const origKService = process.env.K_SERVICE;

  afterEach(() => {
    if (origKService === undefined) delete process.env.K_SERVICE;
    else process.env.K_SERVICE = origKService;
  });

  it('verifyRouterSecret uses constant-time SHA-256 comparison', () => {
    assert.equal(verifyRouterSecret('my-secret', 'my-secret'), true);
    assert.equal(verifyRouterSecret('my-secret', 'different-length-secret'), false);
    assert.equal(verifyRouterSecret('my-secret', 'my-secrex'), false);
    assert.equal(verifyRouterSecret('', 'my-secret'), false);
    assert.equal(verifyRouterSecret(null, 'my-secret'), false);
    assert.equal(verifyRouterSecret('my-secret', undefined), false);
  });

  it('fails closed on /api/* when ENVIRONMENT is production even if LAB_ROUTER_SECRET is missing', async () => {
    delete process.env.K_SERVICE;
    const app = createBaseLabApp({
      labSlug: 'test-lab',
      env: { ENVIRONMENT: 'production' },
      kv: new MemoryKvAdapter({ labSlug: 'test-lab' }),
      registerRoutes: (honoApp, wrap) => {
        honoApp.get('/api/ping', wrap(async () => new Response('pong', { status: 200 })));
      }
    });

    const healthRes = await app.fetch(new Request('http://localhost/healthz'));
    assert.equal(healthRes.status, 200);

    const apiRes = await app.fetch(new Request('http://localhost/api/ping'));
    assert.equal(apiRes.status, 403);
    assert.deepEqual(await apiRes.json(), { error: 'FORBIDDEN_DIRECT_ORIGIN' });
  });

  it('fails closed on /api/* when K_SERVICE is set even if ENVIRONMENT is development and secret is missing', async () => {
    process.env.K_SERVICE = 'cloud-run-svc';
    const app = createBaseLabApp({
      labSlug: 'test-lab',
      env: { ENVIRONMENT: 'development' },
      kv: new MemoryKvAdapter({ labSlug: 'test-lab' }),
      registerRoutes: (honoApp, wrap) => {
        honoApp.get('/api/ping', wrap(async () => new Response('pong', { status: 200 })));
      }
    });

    const apiRes = await app.fetch(new Request('http://localhost/api/ping'));
    assert.equal(apiRes.status, 403);
  });

  it('allows /api/* with valid x-lab-router-secret and rejects invalid secret', async () => {
    delete process.env.K_SERVICE;
    const app = createBaseLabApp({
      labSlug: 'test-lab',
      env: { ENVIRONMENT: 'production', LAB_ROUTER_SECRET: 'super-secret' },
      kv: new MemoryKvAdapter({ labSlug: 'test-lab' }),
      registerRoutes: (honoApp, wrap) => {
        honoApp.get('/api/ping', wrap(async () => new Response('pong', { status: 200 })));
      }
    });

    const badRes = await app.fetch(
      new Request('http://localhost/api/ping', { headers: { 'x-lab-router-secret': 'wrong' } })
    );
    assert.equal(badRes.status, 403);

    const goodRes = await app.fetch(
      new Request('http://localhost/api/ping', {
        headers: { 'x-lab-router-secret': 'super-secret' }
      })
    );
    assert.equal(goodRes.status, 200);
    assert.equal(await goodRes.text(), 'pong');
  });
});
