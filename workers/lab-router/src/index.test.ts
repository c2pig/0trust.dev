import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { type Env } from './index.ts';

interface CapturedFetch {
  url: string;
  init: RequestInit;
}

describe('0trust-lab-router worker', () => {
  const originalFetch = globalThis.fetch;
  let captured: CapturedFetch | null = null;
  let mockResponse: Response;

  beforeEach(() => {
    captured = null;
    mockResponse = new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      captured = {
        url: typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url,
        init: init ?? {}
      };
      return mockResponse;
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('redirects root path / to https://0trust.dev/', async () => {
    const res = await worker.fetch(new Request('https://lab.0trust.dev/'));
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), 'https://0trust.dev/');
    assert.equal(captured, null);
  });

  it('routes /api/workforce-journey/* to Cloud Run when CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY is set', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://0trust-lab-workforce-journey-abc.a.run.app/',
      LAB_ROUTER_SECRET: 'super-secret-value'
    };

    const req = new Request('https://lab.0trust.dev/api/workforce-journey/entra/login?redirect=/app', {
      method: 'GET',
      headers: {
        Host: 'lab.0trust.dev',
        'X-Lab-Router-Secret': 'spoofed-client-secret'
      }
    });

    await worker.fetch(req, env);

    assert.ok(captured);
    assert.equal(
      captured.url,
      'https://0trust-lab-workforce-journey-abc.a.run.app/api/workforce-journey/entra/login?redirect=/app'
    );
    assert.equal(captured.init.redirect, 'manual');

    const headers = new Headers(captured.init.headers);
    assert.equal(headers.get('host'), '0trust-lab-workforce-journey-abc.a.run.app');
    assert.equal(headers.get('x-forwarded-host'), 'lab.0trust.dev');
    assert.equal(headers.get('x-forwarded-proto'), 'https');
    assert.equal(headers.get('x-lab-router-secret'), 'super-secret-value');
  });

  it('falls back to Pages origin for /api/workforce-journey/* when Cloud Run origin is unset and strips client secret', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: '',
      LAB_ROUTER_SECRET: 'super-secret-value'
    };

    const req = new Request('https://lab.0trust.dev/api/workforce-journey/config', {
      headers: {
        'X-Lab-Router-Secret': 'spoofed-client-secret'
      }
    });

    await worker.fetch(req, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/api/workforce-journey/config');
    const headers = new Headers(captured.init.headers);
    assert.equal(headers.get('x-forwarded-host'), 'lab.0trust.dev');
    assert.equal(headers.get('x-forwarded-proto'), 'https');
    assert.equal(headers.get('x-lab-router-secret'), null);
  });

  it('routes /<slug>/api/* to Cloud Run (stripping /<slug>) when set, else Pages', async () => {
    const envWithCloudRun: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'router-secret-123'
    };

    const req1 = new Request('https://lab.0trust.dev/workforce-journey/api/workforce-journey/config?mode=live');
    await worker.fetch(req1, envWithCloudRun);

    assert.ok(captured);
    assert.equal(captured.url, 'https://wf-svc.a.run.app/api/workforce-journey/config?mode=live');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'router-secret-123');

    captured = null;
    const req2 = new Request('https://lab.0trust.dev/workforce-journey/api/workforce-journey/config?mode=live', {
      headers: { 'X-Lab-Router-Secret': 'attacker-secret' }
    });
    await worker.fetch(req2, { LAB_ROUTER_SECRET: 'router-secret-123' });

    assert.ok(captured);
    assert.equal(
      captured.url,
      'https://0trust-lab-workforce-journey.pages.dev/api/workforce-journey/config?mode=live'
    );
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);
  });

  it('routes static SPA paths (/<slug> and /<slug>/assets/*) to Pages even when Cloud Run origin is set', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'router-secret-123'
    };

    const reqRoot = new Request('https://lab.0trust.dev/workforce-journey', {
      headers: { 'X-Lab-Router-Secret': 'spoofed' }
    });
    await worker.fetch(reqRoot, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);

    captured = null;
    const reqAsset = new Request('https://lab.0trust.dev/workforce-journey/assets/index-123.js', {
      headers: { 'X-Lab-Router-Secret': 'spoofed' }
    });
    await worker.fetch(reqAsset, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/assets/index-123.js');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);
  });

  it('maps /api/resilience/* to resilience-tabletop Cloud Run or Pages fallback', async () => {
    const req = new Request('https://lab.0trust.dev/api/resilience/probe-delete', {
      method: 'POST',
      body: JSON.stringify({ target: 'snapshot-1' })
    });

    await worker.fetch(req, {
      CLOUD_RUN_ORIGIN_RESILIENCE_TABLETOP: 'https://resilience-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-9'
    });

    assert.ok(captured);
    assert.equal(captured.url, 'https://resilience-svc.a.run.app/api/resilience/probe-delete');
    assert.equal(captured.init.method, 'POST');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'secret-9');

    captured = null;
    const reqFallback = new Request('https://lab.0trust.dev/api/resilience/probe-delete', { method: 'POST' });
    await worker.fetch(reqFallback, {});

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-resilience-tabletop.pages.dev/api/resilience/probe-delete');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);
  });

  it('preserves redirect manual, Set-Cookie, and Location headers on OAuth callbacks', async () => {
    mockResponse = new Response(null, {
      status: 302,
      headers: {
        Location: 'https://lab.0trust.dev/workforce-journey?auth=ok',
        'Set-Cookie': 'lab1_session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax'
      }
    });

    const req = new Request('https://lab.0trust.dev/api/workforce-journey/entra/callback?code=xyz');
    const res = await worker.fetch(req, {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-1'
    });

    assert.ok(captured);
    assert.equal(captured.init.redirect, 'manual');
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), 'https://lab.0trust.dev/workforce-journey?auth=ok');
    assert.equal(
      res.headers.get('set-cookie'),
      'lab1_session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
  });

  it('normalizes double slashes after /<slug> to prevent scheme-relative SSRF', async () => {
    const req = new Request('https://lab.0trust.dev/workforce-journey//evil.com/steal');
    await worker.fetch(req, {});

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/evil.com/steal');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await worker.fetch(new Request('https://lab.0trust.dev/unknown-lab/test'));
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error: string; path: string; available_labs: string[] };
    assert.equal(body.error, 'LAB_ROUTE_NOT_FOUND');
    assert.equal(body.path, '/unknown-lab/test');
    assert.equal(body.available_labs.length, 9);
  });

  it('generates fresh W3C traceparent when absent and forwards it upstream', async () => {
    const req = new Request('https://lab.0trust.dev/api/workforce-journey/config');
    await worker.fetch(req, {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app'
    });

    assert.ok(captured);
    const forwardedTraceparent = new Headers(captured.init.headers).get('traceparent');
    assert.ok(forwardedTraceparent);
    assert.match(forwardedTraceparent, /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  });

  it('preserves incoming traceId with a new edgeSpanId and exports non-blocking OTLP trace + log without secrets/PII', async () => {
    const otlpRequests: Array<{ url: string; headers: Headers; body: any }> = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/traces') || url.endsWith('/v1/logs')) {
        otlpRequests.push({
          url,
          headers: new Headers(init?.headers),
          body: JSON.parse(String(init?.body || '{}'))
        });
        return new Response(null, { status: 200 });
      }
      captured = { url, init: init ?? {} };
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const incomingSpanId = '00f067aa0ba902b7';
    const waitUntilPromises: Promise<unknown>[] = [];

    const req = new Request(
      'https://lab.0trust.dev/api/agentic-transaction/mcp/call?token=leak123&session=sess_42',
      {
        method: 'POST',
        headers: {
          traceparent: `00-${incomingTraceId}-${incomingSpanId}-01`,
          Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyIn0.RAW_SIG_MUST_NOT_LEAK',
          Cookie: 'secret_cookie=abc',
          'CF-Connecting-IP': '198.51.100.10'
        }
      }
    );

    const res = await worker.fetch(
      req,
      {
        CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app',
        LAB_ROUTER_SECRET: 'router-secret-xyz',
        OTLP_ENDPOINT: 'https://otlp-gateway-prod-ap-southeast-1.grafana.net/otlp',
        OTLP_AUTH_HEADER: 'Basic b3RscF90ZXN0OnRva2Vu'
      },
      {
        waitUntil: (p) => waitUntilPromises.push(p)
      }
    );

    assert.equal(res.status, 200);
    assert.ok(captured);
    const upstreamTraceparent = new Headers(captured.init.headers).get('traceparent')!;
    const match = upstreamTraceparent.match(/^00-([0-9a-f]{32})-([0-9a-f]{16})-01$/);
    assert.ok(match);
    assert.equal(match[1], incomingTraceId);
    assert.notEqual(match[2], incomingSpanId);
    assert.equal(res.headers.get('traceparent'), upstreamTraceparent);

    await Promise.all(waitUntilPromises);
    assert.equal(otlpRequests.length, 2);

    const traceReq = otlpRequests.find((r) => r.url.endsWith('/v1/traces'));
    const logReq = otlpRequests.find((r) => r.url.endsWith('/v1/logs'));
    assert.ok(traceReq);
    assert.ok(logReq);
    assert.equal(traceReq.headers.get('authorization'), 'Basic b3RscF90ZXN0OnRva2Vu');
    assert.equal(logReq.headers.get('authorization'), 'Basic b3RscF90ZXN0OnRva2Vu');

    for (const reqItem of [traceReq, logReq]) {
      const serialized = JSON.stringify(reqItem.body);
      assert.ok(!serialized.includes('RAW_SIG_MUST_NOT_LEAK'));
      assert.ok(!serialized.includes('router-secret-xyz'));
      assert.ok(!serialized.includes('b3RscF90ZXN0OnRva2Vu'));
      assert.ok(!serialized.includes('leak123'));
      assert.ok(!serialized.includes('secret_cookie'));
      assert.ok(!serialized.includes('198.51.100.10'));
    }

    const resourceSpan = traceReq.body.resourceSpans[0];
    assert.equal(
      resourceSpan.resource.attributes.find((a: any) => a.key === 'service.name').value.stringValue,
      '0trust-lab-router'
    );
    const span = resourceSpan.scopeSpans[0].spans[0];
    assert.equal(span.traceId, incomingTraceId);
    assert.equal(span.spanId, match[2]);
    assert.equal(span.parentSpanId, incomingSpanId);
    assert.equal(
      span.attributes.find((a: any) => a.key === 'http.target').value.stringValue,
      '/api/agentic-transaction/mcp/call'
    );
    assert.equal(
      span.attributes.find((a: any) => a.key === '0trust.lab_slug').value.stringValue,
      'agentic-transaction'
    );
    assert.equal(
      span.attributes.find((a: any) => a.key === '0trust.upstream_type').value.stringValue,
      'cloud_run'
    );
    assert.equal(
      span.attributes.find((a: any) => a.key === '0trust.redaction_applied').value.boolValue,
      true
    );

    const resourceLog = logReq.body.resourceLogs[0];
    assert.equal(
      resourceLog.resource.attributes.find((a: any) => a.key === 'service.name').value.stringValue,
      '0trust-lab-router'
    );
    const logRecord = resourceLog.scopeLogs[0].logRecords[0];
    const logBody = JSON.parse(logRecord.body.stringValue);
    assert.equal(logBody.trace_id, incomingTraceId);
    assert.equal(logBody.status, 200);
    assert.equal(logBody.redaction_applied, true);
  });

  it('routes both /api/state and /agentic-transaction/api/state to agentic-transaction upstream', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-2'
    };

    const res1 = await worker.fetch(new Request('https://lab.0trust.dev/api/state?session=s1'), env);
    assert.equal(res1.status, 200);
    assert.ok(captured);
    assert.equal(captured.url, 'https://agentic-svc.a.run.app/api/state?session=s1');

    captured = null;
    const res2 = await worker.fetch(
      new Request('https://lab.0trust.dev/agentic-transaction/api/state?session=s1'),
      env
    );
    assert.equal(res2.status, 200);
    assert.ok(captured);
    assert.equal(captured.url, 'https://agentic-svc.a.run.app/api/state?session=s1');
  });

  it('echoes traceparent on 404 responses', async () => {
    const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const incomingSpanId = '00f067aa0ba902b7';
    const res = await worker.fetch(
      new Request('https://lab.0trust.dev/unknown-lab/test', {
        headers: { traceparent: `00-${incomingTraceId}-${incomingSpanId}-01` }
      })
    );
    assert.equal(res.status, 404);
    const tp = res.headers.get('traceparent');
    assert.ok(tp);
    assert.match(tp, new RegExp(`^00-${incomingTraceId}-[0-9a-f]{16}-01$`));
  });

  it('returns 502 JSON with traceparent and exports error OTLP trace + log when upstream fetch throws', async () => {
    const otlpRequests: Array<{ url: string; body: any }> = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/traces') || url.endsWith('/v1/logs')) {
        otlpRequests.push({
          url,
          body: JSON.parse(String(init?.body || '{}'))
        });
        return new Response(null, { status: 200 });
      }
      throw new Error('ECONNREFUSED upstream down');
    }) as typeof fetch;

    const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const incomingSpanId = '00f067aa0ba902b7';
    const waitUntilPromises: Promise<unknown>[] = [];

    const res = await worker.fetch(
      new Request('https://lab.0trust.dev/api/agentic-transaction/mcp/call', {
        headers: {
          traceparent: `00-${incomingTraceId}-${incomingSpanId}-01`,
          Authorization: 'Bearer sk_live_secret123'
        }
      }),
      {
        CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app',
        OTLP_ENDPOINT: 'https://otlp.example.com/otlp'
      },
      { waitUntil: (p) => waitUntilPromises.push(p) }
    );

    assert.equal(res.status, 502);
    const tp = res.headers.get('traceparent');
    assert.ok(tp);
    assert.match(tp, new RegExp(`^00-${incomingTraceId}-[0-9a-f]{16}-01$`));

    const body = (await res.json()) as { error: string; lab: string; trace_id: string };
    assert.equal(body.error, 'UPSTREAM_FETCH_FAILED');
    assert.equal(body.lab, 'agentic-transaction');
    assert.equal(body.trace_id, incomingTraceId);

    await Promise.all(waitUntilPromises);
    assert.equal(otlpRequests.length, 2);
    const traceReq = otlpRequests.find((r) => r.url.endsWith('/v1/traces'));
    const logReq = otlpRequests.find((r) => r.url.endsWith('/v1/logs'));
    assert.ok(traceReq);
    assert.ok(logReq);

    const serialized = JSON.stringify(otlpRequests);
    assert.ok(!serialized.includes('sk_live_secret123'));

    const span = traceReq.body.resourceSpans[0].scopeSpans[0].spans[0];
    assert.equal(span.status.code, 2);
    assert.equal(
      span.attributes.find((a: any) => a.key === '0trust.redaction_applied').value.boolValue,
      true
    );

    const logBody = JSON.parse(logReq.body.resourceLogs[0].scopeLogs[0].logRecords[0].body.stringValue);
    assert.equal(logBody.status, 502);
    assert.equal(logBody.redaction_applied, true);
  });

  it('enforces Turnstile verification, single-session 3m lease lock, and per-lease quota for gated labs', async () => {
    const { LabLeaseDO } = await import('./lease.ts');

    const doMap = new Map<string, InstanceType<typeof LabLeaseDO>>();
    const createMemoryDo = () => {
      const store = new Map<string, unknown>();
      return new LabLeaseDO({
        storage: {
          async get<T>(k: string) {
            return store.get(k) as T | undefined;
          },
          async put<T>(k: string, v: T) {
            store.set(k, v);
          },
          async delete(k: string) {
            return store.delete(k);
          }
        }
      });
    };

    const leaseNamespace = {
      idFromName(name: string) {
        return name;
      },
      get(id: unknown) {
        const key = String(id);
        let instance = doMap.get(key);
        if (!instance) {
          instance = createMemoryDo();
          doMap.set(key, instance);
        }
        return {
          fetch(input: string | Request, init?: RequestInit) {
            const req = typeof input === 'string' ? new Request(input, init) : input;
            return instance!.fetch(req);
          }
        };
      }
    };

    let turnstileShouldPass = true;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        return new Response(
          JSON.stringify(
            turnstileShouldPass
              ? { success: true, hostname: 'lab.0trust.dev', action: 'lease_sase_tunnel' }
              : { success: false, 'error-codes': ['invalid-input-response'] }
          ),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      captured = { url, init: init ?? {} };
      return mockResponse;
    }) as typeof fetch;

    const env: Env = {
      LAB_LEASE: leaseNamespace,
      LEASE_GATED_LABS: 'sase-tunnel',
      LEASE_DURATION_SECONDS: '180',
      LEASE_MAX_CALLS: '2',
      LEASE_DAILY_MAX_CALLS: '10',
      TURNSTILE_SITE_KEY: '0x4AAAAAAGVF1oWC5CsFWn-J',
      TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
      CLOUD_RUN_ORIGIN_SASE_TUNNEL: 'https://sase-svc.a.run.app',
      LAB_ROUTER_SECRET: 'router-secret'
    };

    // 1. Unauthenticated API call fails closed with 423 LEASE_REQUIRED
    const unauthApi = await worker.fetch(
      new Request('https://lab.0trust.dev/api/sase-tunnel/evaluate-access', { method: 'POST' }),
      env
    );
    assert.equal(unauthApi.status, 423);
    assert.equal(captured, null);

    // 2. Failed Turnstile verification returns 403
    turnstileShouldPass = false;
    const failedAcquire = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turnstileToken: 'bad-token' })
      }),
      env
    );
    assert.equal(failedAcquire.status, 403);

    // 3. Valid Turnstile acquires exclusive lease and sets HttpOnly cookie
    turnstileShouldPass = true;
    const acquireRes = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.5' },
        body: JSON.stringify({ turnstileToken: 'valid-token' })
      }),
      env
    );
    assert.equal(acquireRes.status, 200);
    const setCookie = acquireRes.headers.get('Set-Cookie') || '';
    assert.ok(setCookie.includes('lab_lease_sase-tunnel='));
    assert.ok(setCookie.includes('HttpOnly'));
    const cookiePair = setCookie.split(';')[0];

    // 4. Second visitor cannot acquire while lease is active (423)
    const secondVisitor = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turnstileToken: 'valid-token-2' })
      }),
      env
    );
    assert.equal(secondVisitor.status, 423);

    // 5. Lease owner can call API up to LEASE_MAX_CALLS (2), then gets 429
    for (let i = 0; i < 2; i++) {
      const okCall = await worker.fetch(
        new Request('https://lab.0trust.dev/api/sase-tunnel/evaluate-access', {
          method: 'POST',
          headers: { Cookie: cookiePair }
        }),
        env
      );
      assert.equal(okCall.status, 200);
    }
    const overQuota = await worker.fetch(
      new Request('https://lab.0trust.dev/api/sase-tunnel/evaluate-access', {
        method: 'POST',
        headers: { Cookie: cookiePair }
      }),
      env
    );
    assert.equal(overQuota.status, 429);

    // 6. Owner releases lease -> second visitor can now acquire
    const releaseRes = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/release', {
        method: 'POST',
        headers: { Cookie: cookiePair }
      }),
      env
    );
    assert.equal(releaseRes.status, 200);

    const nextVisitor = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turnstileToken: 'valid-token-3' })
      }),
      env
    );
    assert.equal(nextVisitor.status, 200);
  });

  it('fails closed on Turnstile missing/mismatched hostname and action', async () => {
    const { verifyTurnstileToken } = await import('./turnstile.ts');

    const cases = [
      { payload: { success: true, action: 'lease_sase_tunnel' }, expectedError: 'TURNSTILE_HOSTNAME_MISMATCH' },
      { payload: { success: true, hostname: 'evil.example.com', action: 'lease_sase_tunnel' }, expectedError: 'TURNSTILE_HOSTNAME_MISMATCH' },
      { payload: { success: true, hostname: 'lab.0trust.dev' }, expectedError: 'TURNSTILE_ACTION_MISMATCH' },
      { payload: { success: true, hostname: 'lab.0trust.dev', action: 'wrong_action' }, expectedError: 'TURNSTILE_ACTION_MISMATCH' }
    ];

    for (const c of cases) {
      const res = await verifyTurnstileToken({
        secretKey: 'secret',
        token: 'tok',
        expectedHostname: 'lab.0trust.dev',
        expectedAction: 'lease_sase_tunnel',
        fetchImpl: (async () =>
          new Response(JSON.stringify(c.payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          })) as typeof fetch
      });
      assert.equal(res.ok, false);
      assert.equal(res.errorCode, c.expectedError);
    }
  });

  it('fails closed with 503 SERVICE_UNAVAILABLE when lab is gated and LAB_LEASE binding is absent', async () => {
    const env: Env = {
      LEASE_GATED_LABS: 'sase-tunnel',
      CLOUD_RUN_ORIGIN_SASE_TUNNEL: 'https://sase-svc.a.run.app'
    };

    const statusRes = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/status'),
      env
    );
    assert.equal(statusRes.status, 503);
    assert.equal(((await statusRes.json()) as { error: string }).error, 'SERVICE_UNAVAILABLE');

    const apiRes = await worker.fetch(
      new Request('https://lab.0trust.dev/api/sase-tunnel/evaluate-access', { method: 'POST' }),
      env
    );
    assert.equal(apiRes.status, 503);
    assert.equal(((await apiRes.json()) as { error: string }).error, 'SERVICE_UNAVAILABLE');
    assert.equal(captured, null);
  });

  it('does not clear cookie on non-owner /release, strips lab_lease_* cookies upstream, and enforces daily quota + alarm()', async () => {
    const { LabLeaseDO } = await import('./lease.ts');
    const store = new Map<string, unknown>();
    let alarmScheduled: number | Date | null = null;
    const doInstance = new LabLeaseDO({
      storage: {
        async get<T>(k: string) {
          return store.get(k) as T | undefined;
        },
        async put<T>(k: string, v: T) {
          store.set(k, v);
        },
        async delete(k: string) {
          return store.delete(k);
        },
        async setAlarm(t: number | Date) {
          alarmScheduled = t;
        }
      }
    });

    const leaseNamespace = {
      idFromName: (name: string) => name,
      get: () => ({
        fetch: (input: string | Request, init?: RequestInit) =>
          doInstance.fetch(typeof input === 'string' ? new Request(input, init) : input)
      })
    };

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        return new Response(
          JSON.stringify({ success: true, hostname: 'lab.0trust.dev', action: 'lease_sase_tunnel' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      captured = { url, init: init ?? {} };
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const env: Env = {
      LAB_LEASE: leaseNamespace,
      LEASE_GATED_LABS: 'sase-tunnel',
      LEASE_DURATION_SECONDS: '180',
      LEASE_MAX_CALLS: '10',
      LEASE_DAILY_MAX_CALLS: '1',
      TURNSTILE_SECRET_KEY: 'test-secret',
      CLOUD_RUN_ORIGIN_SASE_TUNNEL: 'https://sase-svc.a.run.app'
    };

    const acquireRes = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turnstileToken: 'tok' })
      }),
      env
    );
    assert.equal(acquireRes.status, 200);
    assert.ok(alarmScheduled !== null);
    const ownerCookie = (acquireRes.headers.get('Set-Cookie') || '').split(';')[0];

    // Non-owner /release must NOT clear lab_lease_sase-tunnel cookie
    const nonOwnerRelease = await worker.fetch(
      new Request('https://lab.0trust.dev/api/lease/sase-tunnel/release', {
        method: 'POST',
        headers: { Cookie: 'lab_lease_sase-tunnel=forged-token' }
      }),
      env
    );
    assert.equal(nonOwnerRelease.status, 200);
    assert.equal(((await nonOwnerRelease.json()) as { released: boolean }).released, false);
    assert.equal(nonOwnerRelease.headers.get('Set-Cookie'), null);

    // Owner API call strips lab_lease_* cookies before forwarding upstream
    const apiCall = await worker.fetch(
      new Request('https://lab.0trust.dev/api/sase-tunnel/evaluate-access', {
        method: 'POST',
        headers: { Cookie: `${ownerCookie}; other_cookie=keepme` }
      }),
      env
    );
    assert.equal(apiCall.status, 200);
    assert.ok(captured);
    assert.equal(new Headers(captured.init.headers).get('cookie'), 'other_cookie=keepme');

    // Daily quota (1) exhausted -> 429 DAILY_QUOTA_EXCEEDED
    const dailyOver = await worker.fetch(
      new Request('https://lab.0trust.dev/api/sase-tunnel/evaluate-access', {
        method: 'POST',
        headers: { Cookie: ownerCookie }
      }),
      env
    );
    assert.equal(dailyOver.status, 429);
    assert.equal(((await dailyOver.json()) as { error: string }).error, 'DAILY_QUOTA_EXCEEDED');

    // alarm() cleans up expired lease
    const lease = store.get('lease') as { expiresAt: number };
    store.set('lease', { ...lease, expiresAt: Date.now() - 1000 });
    await doInstance.alarm();
    assert.equal(store.get('lease'), undefined);
  });

  it('returns 504 UPSTREAM_TIMEOUT when upstream fetch aborts', async () => {
    globalThis.fetch = (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    const res = await worker.fetch(
      new Request('https://lab.0trust.dev/api/agentic-transaction/mcp/call'),
      { CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app' }
    );
    assert.equal(res.status, 504);
    assert.equal(((await res.json()) as { error: string }).error, 'UPSTREAM_TIMEOUT');
  });
});
