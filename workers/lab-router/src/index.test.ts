import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { buildWorkbenchRoutes, upstreamServiceName, UPSTREAM_TIMEOUT_MS, type Env } from './index.ts';
import { clearAccessJwksCache } from './accessJwt.ts';
import { verifyRouterToken } from '../../../packages/lab-runtime/src/routerToken.ts';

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

  it('proxies root path / and hub assets to https://0trust.dev/', async () => {
    const res = await worker.fetch(new Request('https://old-lab.0trust.dev/'));
    assert.equal(res.status, 200);
    assert.equal(captured?.url, 'https://0trust.dev/');

    const assetRes = await worker.fetch(new Request('https://old-lab.0trust.dev/assets/index-abc.js'));
    assert.equal(assetRes.status, 200);
    assert.equal(captured?.url, 'https://0trust.dev/assets/index-abc.js');
  });

  it('routes /api/workforce-journey/* to Cloud Run when CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY is set', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://0trust-lab-workforce-journey-abc.a.run.app/',
      LAB_ROUTER_SECRET: 'super-secret-value'
    };

    const req = new Request('https://old-lab.0trust.dev/api/workforce-journey/entra/login?redirect=/app', {
      method: 'GET',
      headers: {
        Host: 'old-lab.0trust.dev',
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
    assert.equal(headers.get('x-forwarded-host'), 'old-lab.0trust.dev');
    assert.equal(headers.get('x-forwarded-proto'), 'https');
    assert.equal(headers.get('x-lab-router-secret'), 'super-secret-value');
  });

  it('serves the legacy labs on old-lab.0trust.dev and forwards that host', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://0trust-lab-workforce-journey-abc.a.run.app',
      LAB_ROUTER_SECRET: 'super-secret-value'
    };

    await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/workforce-journey/entra/login'),
      env
    );

    assert.ok(captured);
    assert.equal(
      captured.url,
      'https://0trust-lab-workforce-journey-abc.a.run.app/api/workforce-journey/entra/login'
    );
    assert.equal(new Headers(captured.init.headers).get('x-forwarded-host'), 'old-lab.0trust.dev');

    captured = null;
    await worker.fetch(new Request('https://old-lab.0trust.dev/data-byok'), env);
    assert.equal(captured?.url, 'https://0trust-lab-data-byok.pages.dev/');
  });

  it('falls back to Pages origin for /api/workforce-journey/* when Cloud Run origin is unset and strips client secret', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: '',
      LAB_ROUTER_SECRET: 'super-secret-value'
    };

    const req = new Request('https://old-lab.0trust.dev/api/workforce-journey/config', {
      headers: {
        'X-Lab-Router-Secret': 'spoofed-client-secret'
      }
    });

    await worker.fetch(req, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/api/workforce-journey/config');
    const headers = new Headers(captured.init.headers);
    assert.equal(headers.get('x-forwarded-host'), 'old-lab.0trust.dev');
    assert.equal(headers.get('x-forwarded-proto'), 'https');
    assert.equal(headers.get('x-lab-router-secret'), null);
  });

  it('routes /<slug>/api/* to Cloud Run (stripping /<slug>) when set, else Pages', async () => {
    const envWithCloudRun: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'router-secret-123'
    };

    const req1 = new Request('https://old-lab.0trust.dev/workforce-journey/api/workforce-journey/config?mode=live');
    await worker.fetch(req1, envWithCloudRun);

    assert.ok(captured);
    assert.equal(captured.url, 'https://wf-svc.a.run.app/api/workforce-journey/config?mode=live');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'router-secret-123');

    captured = null;
    const req2 = new Request('https://old-lab.0trust.dev/workforce-journey/api/workforce-journey/config?mode=live', {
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

  it('attaches CF-Access-Client-Id/Secret only for Pages origins and strips spoofed headers', async () => {
    const env: Env = {
      CF_ACCESS_SERVICE_TOKEN_ID: 'svc-id-123.access',
      CF_ACCESS_SERVICE_TOKEN_SECRET: 'svc-secret-456',
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'router-secret-123'
    };

    const pagesReq = new Request('https://old-lab.0trust.dev/workforce-journey/', {
      headers: {
        'CF-Access-Client-Id': 'spoofed-id',
        'CF-Access-Client-Secret': 'spoofed-secret'
      }
    });
    await worker.fetch(pagesReq, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/');
    const pagesHeaders = new Headers(captured.init.headers);
    assert.equal(pagesHeaders.get('cf-access-client-id'), 'svc-id-123.access');
    assert.equal(pagesHeaders.get('cf-access-client-secret'), 'svc-secret-456');

    captured = null;
    const apiReq = new Request('https://old-lab.0trust.dev/api/workforce-journey/config', {
      headers: {
        'CF-Access-Client-Id': 'spoofed-id',
        'CF-Access-Client-Secret': 'spoofed-secret'
      }
    });
    await worker.fetch(apiReq, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://wf-svc.a.run.app/api/workforce-journey/config');
    const apiHeaders = new Headers(captured.init.headers);
    assert.equal(apiHeaders.get('cf-access-client-id'), null);
    assert.equal(apiHeaders.get('cf-access-client-secret'), null);
  });

  it('routes static SPA paths (/<slug> and /<slug>/assets/*) to Pages even when Cloud Run origin is set', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'router-secret-123'
    };

    const reqRoot = new Request('https://old-lab.0trust.dev/workforce-journey', {
      headers: { 'X-Lab-Router-Secret': 'spoofed' }
    });
    await worker.fetch(reqRoot, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);

    captured = null;
    const reqAsset = new Request('https://old-lab.0trust.dev/workforce-journey/assets/index-123.js', {
      headers: { 'X-Lab-Router-Secret': 'spoofed' }
    });
    await worker.fetch(reqAsset, env);

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/assets/index-123.js');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);
  });

  it('routes /api/resilience-tabletop/* to resilience-tabletop and rejects legacy /api/resilience/* with 404', async () => {
    const legacyReq = new Request('https://old-lab.0trust.dev/api/resilience/probe-delete', {
      method: 'POST',
      body: JSON.stringify({ target: 'snapshot-1' })
    });

    const legacyRes = await worker.fetch(legacyReq, {
      CLOUD_RUN_ORIGIN_RESILIENCE_TABLETOP: 'https://resilience-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-9'
    });
    assert.equal(legacyRes.status, 404);
    assert.equal(((await legacyRes.json()) as { error: string }).error, 'LAB_ROUTE_NOT_FOUND');
    assert.equal(captured, null);

    captured = null;
    const reqCanonical = new Request('https://old-lab.0trust.dev/api/resilience-tabletop/probe-delete?mode=worm', {
      method: 'POST',
      body: JSON.stringify({ target: 'snapshot-2' })
    });

    await worker.fetch(reqCanonical, {
      CLOUD_RUN_ORIGIN_RESILIENCE_TABLETOP: 'https://resilience-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-9'
    });

    assert.ok(captured);
    assert.equal(
      captured.url,
      'https://resilience-svc.a.run.app/api/resilience-tabletop/probe-delete?mode=worm'
    );
    assert.equal(captured.init.method, 'POST');
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'secret-9');

    captured = null;
    const reqCanonicalFallback = new Request('https://old-lab.0trust.dev/api/resilience-tabletop/probe-delete', {
      method: 'POST'
    });
    await worker.fetch(reqCanonicalFallback, {});

    assert.ok(captured);
    assert.equal(
      captured.url,
      'https://0trust-lab-resilience-tabletop.pages.dev/api/resilience-tabletop/probe-delete'
    );
    assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), null);
  });

  it('preserves redirect manual, Set-Cookie, and Location headers on OAuth callbacks', async () => {
    mockResponse = new Response(null, {
      status: 302,
      headers: {
        Location: 'https://old-lab.0trust.dev/workforce-journey?auth=ok',
        'Set-Cookie': 'lab1_session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax'
      }
    });

    const req = new Request('https://old-lab.0trust.dev/api/workforce-journey/entra/callback?code=xyz');
    const res = await worker.fetch(req, {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-1'
    });

    assert.ok(captured);
    assert.equal(captured.init.redirect, 'manual');
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), 'https://old-lab.0trust.dev/workforce-journey?auth=ok');
    assert.equal(
      res.headers.get('set-cookie'),
      'lab1_session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax'
    );
  });

  it('normalizes double slashes after /<slug> to prevent scheme-relative SSRF', async () => {
    const req = new Request('https://old-lab.0trust.dev/workforce-journey//evil.com/steal');
    await worker.fetch(req, {});

    assert.ok(captured);
    assert.equal(captured.url, 'https://0trust-lab-workforce-journey.pages.dev/evil.com/steal');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await worker.fetch(new Request('https://old-lab.0trust.dev/unknown-lab/test'));
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error: string; path: string; available_labs: string[] };
    assert.equal(body.error, 'LAB_ROUTE_NOT_FOUND');
    assert.equal(body.path, '/unknown-lab/test');
    assert.equal(body.available_labs.length, 9);
  });

  it('generates fresh W3C traceparent when absent and forwards it upstream', async () => {
    const req = new Request('https://old-lab.0trust.dev/api/workforce-journey/config');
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
      'https://old-lab.0trust.dev/api/agentic-transaction/mcp/call?token=leak123&session=sess_42',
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
    // The upstream traceparent carries the router's client span id; the response keeps the server span id.
    const serverSpanId = res.headers.get('traceparent')!.split('-')[2];
    assert.notEqual(serverSpanId, match[2]);

    await Promise.all(waitUntilPromises);
    assert.equal(otlpRequests.length, 3);

    const spanKind = (r: { body: any }) => r.body.resourceSpans[0].scopeSpans[0].spans[0].kind;
    const clientReq = otlpRequests.find((r) => r.url.endsWith('/v1/traces') && spanKind(r) === 3);
    assert.ok(clientReq);
    const clientSpan = clientReq.body.resourceSpans[0].scopeSpans[0].spans[0];
    assert.equal(clientSpan.spanId, match[2]);
    assert.equal(clientSpan.parentSpanId, serverSpanId);
    assert.equal(
      clientSpan.attributes.find((a: any) => a.key === 'peer.service').value.stringValue,
      'zerotrust-lab-agentic-transaction'
    );

    const traceReq = otlpRequests.find((r) => r.url.endsWith('/v1/traces') && spanKind(r) === 2);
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
    assert.equal(span.spanId, serverSpanId);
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

  it('rejects root /api/state with 404 and routes /api/agentic-transaction/state and slug-prefixed variants to agentic-transaction upstream', async () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app',
      LAB_ROUTER_SECRET: 'secret-2'
    };

    const res1 = await worker.fetch(new Request('https://old-lab.0trust.dev/api/state?session=s1'), env);
    assert.equal(res1.status, 404);
    assert.equal(((await res1.json()) as { error: string }).error, 'LAB_ROUTE_NOT_FOUND');
    assert.equal(captured, null);

    captured = null;
    const res2 = await worker.fetch(
      new Request('https://old-lab.0trust.dev/agentic-transaction/api/state?session=s1'),
      env
    );
    assert.equal(res2.status, 200);
    assert.ok(captured);
    assert.equal(captured.url, 'https://agentic-svc.a.run.app/api/state?session=s1');

    captured = null;
    const res3 = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/agentic-transaction/state?session=s1'),
      env
    );
    assert.equal(res3.status, 200);
    assert.ok(captured);
    assert.equal(captured.url, 'https://agentic-svc.a.run.app/api/agentic-transaction/state?session=s1');

    captured = null;
    const res4 = await worker.fetch(
      new Request('https://old-lab.0trust.dev/agentic-transaction/api/agentic-transaction/state?session=s1'),
      env
    );
    assert.equal(res4.status, 200);
    assert.ok(captured);
    assert.equal(captured.url, 'https://agentic-svc.a.run.app/api/agentic-transaction/state?session=s1');

    captured = null;
    const resFallback = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/agentic-transaction/state?session=s1'),
      {}
    );
    assert.equal(resFallback.status, 200);
    assert.ok(captured);
    assert.equal(
      captured.url,
      'https://0trust-lab-agentic-transaction.pages.dev/api/agentic-transaction/state?session=s1'
    );
  });

  it('echoes traceparent on 404 responses', async () => {
    const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const incomingSpanId = '00f067aa0ba902b7';
    const res = await worker.fetch(
      new Request('https://old-lab.0trust.dev/unknown-lab/test', {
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
      new Request('https://old-lab.0trust.dev/api/agentic-transaction/mcp/call', {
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
    assert.equal(otlpRequests.length, 3);
    const traceReq = otlpRequests.find(
      (r) => r.url.endsWith('/v1/traces') && r.body.resourceSpans[0].scopeSpans[0].spans[0].kind === 2
    );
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
              ? { success: true, hostname: 'old-lab.0trust.dev', action: 'lease_sase_tunnel' }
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
      new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', { method: 'POST' }),
      env
    );
    assert.equal(unauthApi.status, 423);
    assert.equal(captured, null);

    // 2. Failed Turnstile verification returns 403
    turnstileShouldPass = false;
    const failedAcquire = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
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
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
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
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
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
        new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', {
          method: 'POST',
          headers: { Cookie: cookiePair, 'X-Lab-Lease-Id': 'deadbeefdeadbeef' }
        }),
        env
      );
      assert.equal(okCall.status, 200);
      // The origin gets the lease id minted by the lease DO (random hex, never the token), not the client's value.
      const sent = new Headers(captured!.init.headers).get('X-Lab-Lease-Id');
      assert.match(sent ?? '', /^[a-f0-9]{16}$/);
      assert.notEqual(sent, 'deadbeefdeadbeef');
      assert.ok(!cookiePair.includes(sent!), 'lease id is not the lease token');
    }
    const overQuota = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', {
        method: 'POST',
        headers: { Cookie: cookiePair }
      }),
      env
    );
    assert.equal(overQuota.status, 429);

    // 6. Owner releases lease -> second visitor can now acquire
    const releaseRes = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/release', {
        method: 'POST',
        headers: { Cookie: cookiePair }
      }),
      env
    );
    assert.equal(releaseRes.status, 200);

    const nextVisitor = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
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
      { payload: { success: true, hostname: 'old-lab.0trust.dev' }, expectedError: 'TURNSTILE_ACTION_MISMATCH' },
      { payload: { success: true, hostname: 'old-lab.0trust.dev', action: 'wrong_action' }, expectedError: 'TURNSTILE_ACTION_MISMATCH' }
    ];

    for (const c of cases) {
      const res = await verifyTurnstileToken({
        secretKey: 'secret',
        token: 'tok',
        expectedHostname: 'old-lab.0trust.dev',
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
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/status'),
      env
    );
    assert.equal(statusRes.status, 503);
    assert.equal(((await statusRes.json()) as { error: string }).error, 'SERVICE_UNAVAILABLE');

    const apiRes = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', { method: 'POST' }),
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
          JSON.stringify({ success: true, hostname: 'old-lab.0trust.dev', action: 'lease_sase_tunnel' }),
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
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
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
      new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/release', {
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
      new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', {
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
      new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', {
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

  it('waits 30 s for a lab origin, long enough for a Cloud Run cold start', async () => {
    assert.equal(UPSTREAM_TIMEOUT_MS, 30_000);
    let signal: AbortSignal | undefined;
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      signal = init?.signal ?? undefined;
      return new Response('{}', { status: 200 });
    }) as typeof fetch;
    await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/agentic-transaction/mcp/call'),
      { CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app' }
    );
    assert.ok(signal, 'the upstream call carries the timeout signal');
    assert.equal(signal!.aborted, false);
  });

  it('returns 504 UPSTREAM_TIMEOUT when upstream fetch aborts', async () => {
    globalThis.fetch = (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    const res = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/agentic-transaction/mcp/call'),
      { CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app' }
    );
    assert.equal(res.status, 504);
    assert.equal(((await res.json()) as { error: string }).error, 'UPSTREAM_TIMEOUT');
  });

  describe('Cloudflare Access JWT verification & /api/auth/me', () => {
    const teamDomain = 'c2pig.cloudflareaccess.com';
    const aud = 'c13aa6cb71cf869f57a4d4419f45eec352b3cab2d5b7de901d77a3b1d8ac34ea';
    const kid = 'test-access-key-1';

    function toBase64Url(input: string | Uint8Array): string {
      const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
      let binary = '';
      for (const b of bytes) {
        binary += String.fromCharCode(b);
      }
      return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }

    async function signTestJwt(
      privateKey: CryptoKey,
      payload: Record<string, unknown>,
      headerOverrides: Record<string, unknown> = {}
    ): Promise<string> {
      const header = { alg: 'RS256', typ: 'JWT', kid, ...headerOverrides };
      const signingInput = `${toBase64Url(JSON.stringify(header))}.${toBase64Url(JSON.stringify(payload))}`;
      const sigBuffer = await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        privateKey,
        new TextEncoder().encode(signingInput)
      );
      return `${signingInput}.${toBase64Url(new Uint8Array(sigBuffer))}`;
    }

    beforeEach(() => {
      clearAccessJwksCache();
    });

    it('verifies valid Access JWT on /api/auth/me with Visitor SecurityPass fallback and returns 404 for /api/campus/me', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        {
          name: 'RSASSA-PKCS1-v1_5',
          modulusLength: 2048,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256'
        },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;

      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      const jwksResponse = { keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] };

      globalThis.fetch = (async (input: string | URL | Request) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify(jwksResponse), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }) as typeof fetch;

      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud
      };

      const nowSec = Math.floor(Date.now() / 1000);
      const validJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: [aud],
        exp: nowSec + 600,
        email: 'alice.tan@example.com',
        name: 'Alice Tan'
      });

      const fallbackJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud,
        exp: nowSec + 600,
        email: 'bob.lim@example.com',
        name: '  Visitor SecurityPass  '
      });

      const customClaimJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud,
        exp: nowSec + 600,
        email: 'bluecurves@gmail.com',
        custom: { name: 'KBB', groups: ['temp-security-pass'] }
      });

      const legacyCampusMe = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/campus/me', {
          headers: { 'Cf-Access-Jwt-Assertion': validJwt }
        }),
        env
      );
      assert.equal(legacyCampusMe.status, 404);
      assert.equal(((await legacyCampusMe.json()) as { error: string }).error, 'LAB_ROUTE_NOT_FOUND');

      const res1 = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/auth/me', {
          headers: { 'Cf-Access-Jwt-Assertion': validJwt }
        }),
        env
      );
      assert.equal(res1.status, 200);
      assert.equal(res1.headers.get('Cache-Control'), 'no-store');
      assert.deepEqual(await res1.json(), {
        authenticated: true,
        name: 'Alice Tan',
        email: 'alice.tan@example.com',
        expiresAt: new Date((nowSec + 600) * 1000).toISOString()
      });

      const res2 = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/auth/me', {
          headers: { 'Cf-Access-Jwt-Assertion': fallbackJwt }
        }),
        env
      );
      assert.equal(res2.status, 200);
      assert.deepEqual(await res2.json(), {
        authenticated: true,
        name: 'bob.lim',
        email: 'bob.lim@example.com',
        expiresAt: new Date((nowSec + 600) * 1000).toISOString()
      });

      const resCookie = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/auth/me', {
          headers: { Cookie: `other=1; CF_Authorization=${validJwt}` }
        }),
        env
      );
      assert.equal(resCookie.status, 200);
      assert.deepEqual(await resCookie.json(), {
        authenticated: true,
        name: 'Alice Tan',
        email: 'alice.tan@example.com',
        expiresAt: new Date((nowSec + 600) * 1000).toISOString()
      });

      const loginSignedIn = await worker.fetch(
        new Request('https://lab.0trust.dev/api/auth/login?next=https://evil.example', {
          headers: { 'Cf-Access-Jwt-Assertion': validJwt },
          redirect: 'manual'
        }),
        env
      );
      assert.equal(loginSignedIn.status, 302);
      assert.equal(loginSignedIn.headers.get('Location'), '/');

      const loginAnonymous = await worker.fetch(new Request('https://lab.0trust.dev/api/auth/login'), env);
      assert.equal(loginAnonymous.status, 401);

      const resCustom = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/auth/me', {
          headers: { Cookie: `CF_Authorization=${customClaimJwt}` }
        }),
        env
      );
      assert.equal(resCustom.status, 200);
      assert.deepEqual(await resCustom.json(), {
        authenticated: true,
        name: 'KBB',
        email: 'bluecurves@gmail.com',
        expiresAt: new Date((nowSec + 600) * 1000).toISOString()
      });

      const methodNotAllowed = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/auth/me', { method: 'POST' }),
        env
      );
      assert.equal(methodNotAllowed.status, 405);
    });

    it('returns authenticated: false on /api/auth/me for invalid/missing JWTs', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        {
          name: 'RSASSA-PKCS1-v1_5',
          modulusLength: 2048,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256'
        },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;

      const otherKeyPair = (await crypto.subtle.generateKey(
        {
          name: 'RSASSA-PKCS1-v1_5',
          modulusLength: 2048,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256'
        },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;

      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      globalThis.fetch = (async (input: string | URL | Request) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }) as typeof fetch;

      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud
      };
      const nowSec = Math.floor(Date.now() / 1000);

      const expiredJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: [aud],
        exp: nowSec - 120,
        email: 'alice@example.com',
        name: 'Alice'
      });

      const wrongAudJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: ['wrong-aud'],
        exp: nowSec + 600,
        email: 'alice@example.com',
        name: 'Alice'
      });

      const badSigJwt = await signTestJwt(otherKeyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: [aud],
        exp: nowSec + 600,
        email: 'alice@example.com',
        name: 'Alice'
      });

      for (const jwt of [expiredJwt, wrongAudJwt, badSigJwt, 'malformed.jwt']) {
        const res = await worker.fetch(
          new Request('https://old-lab.0trust.dev/api/auth/me', {
            headers: { 'Cf-Access-Jwt-Assertion': jwt }
          }),
          env
        );
        assert.equal(res.status, 200);
        assert.deepEqual(await res.json(), {
          authenticated: false,
          name: null,
          email: null
        });
      }

      const missingHeaderRes = await worker.fetch(new Request('https://old-lab.0trust.dev/api/auth/me'), env);
      assert.equal(missingHeaderRes.status, 200);
      assert.deepEqual(await missingHeaderRes.json(), {
        authenticated: false,
        name: null,
        email: null
      });
    });

    it('strips client-spoofed X-Campus-User-* & X-Verified-User-* headers and injects only X-Verified-User-* upstream', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        {
          name: 'RSASSA-PKCS1-v1_5',
          modulusLength: 2048,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256'
        },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;

      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        captured = { url, init: init ?? {} };
        return mockResponse;
      }) as typeof fetch;

      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud,
        CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app'
      };

      // 1. Unauthenticated request on old-lab.0trust.dev fails closed with 401
      const unauthRes = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/workforce-journey/config', {
          headers: {
            'X-Campus-User-Name': 'Spoofed Admin',
            'X-Campus-User-Email': 'spoof@evil.com',
            'X-Verified-User-Name': 'Spoofed Verified Admin',
            'X-Verified-User-Email': 'spoof-verified@evil.com'
          }
        }),
        env
      );
      assert.equal(unauthRes.status, 401);
      assert.equal(captured, null);

      // 2. Local-dev request (localhost) still strips client-spoofed X-Campus-User-* and X-Verified-User-* headers
      await worker.fetch(
        new Request('http://localhost/api/workforce-journey/config', {
          headers: {
            'X-Campus-User-Name': 'Spoofed Admin',
            'X-Campus-User-Email': 'spoof@evil.com',
            'X-Verified-User-Name': 'Spoofed Verified Admin',
            'X-Verified-User-Email': 'spoof-verified@evil.com'
          }
        }),
        env
      );
      assert.ok(captured);
      const localHeaders = new Headers(captured.init.headers);
      assert.equal(localHeaders.get('x-campus-user-name'), null);
      assert.equal(localHeaders.get('x-campus-user-email'), null);
      assert.equal(localHeaders.get('x-verified-user-name'), null);
      assert.equal(localHeaders.get('x-verified-user-email'), null);

      // 3. Authenticated request overrides spoofed headers and injects only X-Verified-User-* upstream
      captured = null;
      const nowSec = Math.floor(Date.now() / 1000);
      const validJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: [aud],
        exp: nowSec + 600,
        email: 'verified@example.com',
        name: 'Verified Visitor'
      });

      await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/workforce-journey/config', {
          headers: {
            'Cf-Access-Jwt-Assertion': validJwt,
            'X-Campus-User-Name': 'Spoofed Admin',
            'X-Campus-User-Email': 'spoof@evil.com',
            'X-Verified-User-Name': 'Spoofed Verified Admin',
            'X-Verified-User-Email': 'spoof-verified@evil.com'
          }
        }),
        env
      );
      assert.ok(captured);
      const authHeaders = new Headers(captured.init.headers);
      assert.equal(authHeaders.get('x-campus-user-name'), null);
      assert.equal(authHeaders.get('x-campus-user-email'), null);
      assert.equal(authHeaders.get('x-verified-user-name'), 'Verified Visitor');
      assert.equal(authHeaders.get('x-verified-user-email'), 'verified@example.com');
    });

    it('fails closed with 401 on /api/lease/* and /api/<slug>/* without valid Access JWT and succeeds with valid JWT', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        {
          name: 'RSASSA-PKCS1-v1_5',
          modulusLength: 2048,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256'
        },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;

      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
          return new Response(
            JSON.stringify({ success: true, hostname: 'old-lab.0trust.dev', action: 'lease_sase_tunnel' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        captured = { url, init: init ?? {} };
        return mockResponse;
      }) as typeof fetch;

      const { LabLeaseDO } = await import('./lease.ts');
      const store = new Map<string, unknown>();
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
          }
        }
      });

      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud,
        LEASE_GATED_LABS: 'sase-tunnel',
        TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
        CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf-svc.a.run.app',
        CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION: 'https://agentic-svc.a.run.app',
        CLOUD_RUN_ORIGIN_RESILIENCE_TABLETOP: 'https://resilience-svc.a.run.app',
        LAB_LEASE: {
          idFromName: (name: string) => name,
          get: () => ({
            fetch: (input: string | Request, init?: RequestInit) =>
              doInstance.fetch(typeof input === 'string' ? new Request(input, init) : input)
          })
        }
      };

      // Unauthenticated requests to /api/lease/* and canonical /api/<slug>/* fail closed with 401
      const unauthTargets = [
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/status'),
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ turnstileToken: 'tok' })
        }),
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/release', { method: 'POST' }),
        new Request('https://old-lab.0trust.dev/api/workforce-journey/config'),
        new Request('https://old-lab.0trust.dev/workforce-journey/api/workforce-journey/config'),
        new Request('https://old-lab.0trust.dev/api/agentic-transaction/state'),
        new Request('https://old-lab.0trust.dev/api/resilience-tabletop/probe-delete', { method: 'POST' })
      ];

      for (const req of unauthTargets) {
        const res = await worker.fetch(req, env);
        assert.equal(res.status, 401, `Expected 401 for ${req.url}`);
        assert.equal(((await res.json()) as { error: string }).error, 'ACCESS_UNAUTHORIZED');
      }

      // Retired legacy aliases return 404 LAB_ROUTE_NOT_FOUND
      for (const legacyReq of [
        new Request('https://old-lab.0trust.dev/api/campus/me'),
        new Request('https://old-lab.0trust.dev/api/state'),
        new Request('https://old-lab.0trust.dev/api/resilience/probe-delete', { method: 'POST' })
      ]) {
        const res = await worker.fetch(legacyReq, env);
        assert.equal(res.status, 404, `Expected 404 for ${legacyReq.url}`);
        assert.equal(((await res.json()) as { error: string }).error, 'LAB_ROUTE_NOT_FOUND');
      }
      assert.equal(captured, null);

      // Expired JWT also fails closed with 401
      const nowSec = Math.floor(Date.now() / 1000);
      const expiredJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: [aud],
        exp: nowSec - 60,
        email: 'alice@example.com'
      });
      const expiredRes = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
          method: 'POST',
          headers: {
            'Cf-Access-Jwt-Assertion': expiredJwt,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ turnstileToken: 'tok' })
        }),
        env
      );
      assert.equal(expiredRes.status, 401);

      // Valid Access JWT succeeds on /api/lease/* and /api/<slug>/*
      const validJwt = await signTestJwt(keyPair.privateKey, {
        iss: `https://${teamDomain}`,
        aud: [aud],
        exp: nowSec + 600,
        email: 'alice@example.com',
        name: 'Alice'
      });

      const statusRes = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/status', {
          headers: { Cookie: `CF_Authorization=${validJwt}` }
        }),
        env
      );
      assert.equal(statusRes.status, 200);

      const acquireRes = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', {
          method: 'POST',
          headers: {
            Cookie: `CF_Authorization=${validJwt}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ turnstileToken: 'tok' })
        }),
        env
      );
      assert.equal(acquireRes.status, 200);
      const leaseCookie = (acquireRes.headers.get('Set-Cookie') || '').split(';')[0];

      const releaseRes = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/release', {
          method: 'POST',
          headers: {
            Cookie: `CF_Authorization=${validJwt}; ${leaseCookie}`
          }
        }),
        env
      );
      assert.equal(releaseRes.status, 200);

      const apiRes = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/workforce-journey/config', {
          headers: { 'Cf-Access-Jwt-Assertion': validJwt }
        }),
        env
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://wf-svc.a.run.app/api/workforce-journey/config');
    });

    it('lets only the configured E2E service token skip the lease on gated API routes', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;
      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      globalThis.fetch = (async (input: string | URL | Request) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } });
      }) as typeof fetch;

      let leaseConsumed = 0;
      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud,
        LEASE_GATED_LABS: 'all',
        E2E_SERVICE_TOKEN_CLIENT_ID: 'e2e-client.access',
        CLOUD_RUN_ORIGIN_SASE_TUNNEL: 'https://sase-svc.a.run.app',
        LAB_ROUTER_SECRET: 'router-secret',
        LAB_LEASE: {
          idFromName: (name: string) => name,
          get: () => ({
            fetch: async () => {
              leaseConsumed++;
              return new Response('{"error":"LEASE_REQUIRED"}', { status: 423 });
            }
          })
        } as unknown as Env['LAB_LEASE']
      };

      const nowSec = Math.floor(Date.now() / 1000);
      const base = { iss: `https://${teamDomain}`, aud: [aud], exp: nowSec + 600 };
      const e2eJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'e2e-client.access' });
      const otherTokenJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'other-client.access' });
      const userJwt = await signTestJwt(keyPair.privateKey, { ...base, email: 'alice@example.com', name: 'Alice' });
      const call = (jwt: string) =>
        worker.fetch(
          new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', {
            method: 'POST',
            headers: { 'Cf-Access-Jwt-Assertion': jwt }
          }),
          env
        );

      assert.equal((await call(e2eJwt)).status, 200);
      assert.equal(leaseConsumed, 0);
      assert.equal((await call(otherTokenJwt)).status, 423);
      assert.equal((await call(userJwt)).status, 423);
      assert.equal(leaseConsumed, 2);
    });

    it('cookie bridge: only a verified E2E service-token JWT can mint the CF_Authorization cookie; humans never bypass', async () => {
      const gen = async () =>
        (await crypto.subtle.generateKey(
          { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
          true,
          ['sign', 'verify']
        )) as CryptoKeyPair;
      const keyPair = await gen();
      const otherPair = await gen();
      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      globalThis.fetch = (async (input: string | URL | Request) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } });
      }) as typeof fetch;

      let leaseCalls = 0;
      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud,
        CLOUD_RUN_ORIGIN_SASE_TUNNEL: 'https://sase-svc.a.run.app',
        LEASE_GATED_LABS: 'all',
        E2E_SERVICE_TOKEN_CLIENT_ID: 'e2e-client.access',
        LAB_LEASE: {
          idFromName: (n: string) => n,
          get: () => ({ fetch: async () => { leaseCalls++; return new Response('{"state":"available"}', { status: 200 }); } })
        } as unknown as Env['LAB_LEASE']
      };
      const nowSec = Math.floor(Date.now() / 1000);
      const base = { iss: `https://${teamDomain}`, aud: [aud], exp: nowSec + 600 };
      const e2eJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'e2e-client.access' });
      const otherTokenJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'other-client.access' });
      const userJwt = await signTestJwt(keyPair.privateKey, { ...base, email: 'alice@example.com', name: 'Alice' });
      const forgedJwt = await signTestJwt(otherPair.privateKey, { ...base, common_name: 'e2e-client.access' });
      const expiredJwt = await signTestJwt(keyPair.privateKey, { ...base, exp: nowSec - 600, common_name: 'e2e-client.access' });
      const post = (headers: Record<string, string>, method = 'POST') =>
        worker.fetch(new Request('https://lab.0trust.dev/api/auth/e2e-session', { method, headers }), env);

      const ok = await post({ 'Cf-Access-Jwt-Assertion': e2eJwt });
      assert.equal(ok.status, 200);
      const setCookie = ok.headers.get('Set-Cookie') ?? '';
      assert.ok(setCookie.startsWith(`CF_Authorization=${e2eJwt};`));
      assert.match(setCookie, /HttpOnly/);
      assert.match(setCookie, /Secure/);
      assert.match(setCookie, /SameSite=Lax/);
      const maxAge = Number(/Max-Age=(\d+)/.exec(setCookie)?.[1]);
      assert.ok(maxAge > 0 && maxAge <= 600);

      for (const headers of [
        { 'Cf-Access-Jwt-Assertion': userJwt },
        { 'Cf-Access-Jwt-Assertion': otherTokenJwt },
        { 'Cf-Access-Jwt-Assertion': forgedJwt },
        { 'Cf-Access-Jwt-Assertion': expiredJwt },
        { Cookie: `CF_Authorization=${e2eJwt}` },
        {}
      ] as Record<string, string>[]) {
        const res = await post(headers);
        assert.equal(res.status, 403);
        assert.equal(res.headers.get('Set-Cookie'), null);
      }
      assert.equal((await post({ 'Cf-Access-Jwt-Assertion': e2eJwt }, 'GET')).status, 405);
      assert.match((await post({}, 'DELETE')).headers.get('Set-Cookie') ?? '', /Max-Age=0/);

      const status = (cookieJwt: string) =>
        worker.fetch(new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/status', { headers: { Cookie: `CF_Authorization=${cookieJwt}` } }), env);
      assert.equal(((await status(e2eJwt).then((r) => r.json())) as { enabled: boolean }).enabled, false);
      assert.equal(leaseCalls, 0);
      await status(userJwt);
      assert.equal(leaseCalls, 1);
    });

    it('reports E2E bypass use and Turnstile outcomes to OTLP without leaking secrets', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;
      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      const otlpLogs: any[] = [];
      globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        if (url === 'https://otlp.test/otlp/v1/logs') {
          const rec = JSON.parse(String(init?.body)).resourceLogs[0].scopeLogs[0].logRecords[0];
          if (rec.attributes.some((a: any) => a.key === 'event.name')) otlpLogs.push(rec);
          return new Response(null, { status: 204 });
        }
        if (url.startsWith('https://otlp.test/')) return new Response(null, { status: 204 });
        if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
          return new Response(JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } });
      }) as typeof fetch;
      const pending: Promise<unknown>[] = [];
      const ctx = { waitUntil: (p: Promise<unknown>) => { pending.push(p); } };
      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud,
        LEASE_GATED_LABS: 'all',
        E2E_SERVICE_TOKEN_CLIENT_ID: 'e2e-client.access',
        OTLP_ENDPOINT: 'https://otlp.test/otlp',
        OTLP_AUTH_HEADER: 'Basic c2VjcmV0',
        TURNSTILE_SECRET_KEY: 'ts-secret',
        CLOUD_RUN_ORIGIN_SASE_TUNNEL: 'https://sase-svc.a.run.app',
        LAB_ROUTER_SECRET: 'router-secret',
        LAB_LEASE: {
          idFromName: (name: string) => name,
          get: () => ({ fetch: async () => new Response('{"error":"LEASE_REQUIRED"}', { status: 423 }) })
        } as unknown as Env['LAB_LEASE']
      };
      const nowSec = Math.floor(Date.now() / 1000);
      const base = { iss: `https://${teamDomain}`, aud: [aud], exp: nowSec + 600 };
      const e2eJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'e2e-client.access' });
      const userJwt = await signTestJwt(keyPair.privateKey, { ...base, email: 'alice@example.com', name: 'Alice' });
      const api = (headers: Record<string, string>) =>
        worker.fetch(new Request('https://old-lab.0trust.dev/api/sase-tunnel/evaluate-access', { method: 'POST', headers }), env, ctx);
      const attr = (rec: any, key: string) => { const v = rec.attributes.find((a: any) => a.key === key)?.value; return v && (v.stringValue ?? v.intValue ?? v.boolValue); };

      // E2E token without a CI run id: critical. With a run id: info.
      assert.equal((await api({ 'Cf-Access-Jwt-Assertion': e2eJwt })).status, 200);
      assert.equal((await api({ 'Cf-Access-Jwt-Assertion': e2eJwt, 'X-CI-Run-Id': '9876543210' })).status, 200);
      // A visitor with no lease is denied and recorded.
      assert.equal((await api({ 'Cf-Access-Jwt-Assertion': userJwt })).status, 423);
      // A failed Turnstile check is recorded with a reason.
      const acquire = await worker.fetch(
        new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/acquire', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Cf-Access-Jwt-Assertion': userJwt }, body: JSON.stringify({ turnstileToken: 'secret-turnstile-token' }) }),
        env,
        ctx
      );
      assert.equal(acquire.status, 403);
      await Promise.all(pending);

      const bypass = otlpLogs.filter((r) => attr(r, 'event.name') === 'edge.e2e.bypass');
      assert.equal(bypass.length, 2);
      assert.equal(attr(bypass[0], '0trust.severity'), 'critical');
      assert.equal(attr(bypass[0], 'e2e.outside_ci'), true);
      assert.equal(attr(bypass[1], '0trust.severity'), 'info');
      assert.equal(attr(bypass[1], 'e2e.ci_run_id'), '9876543210');
      assert.ok(otlpLogs.some((r) => attr(r, 'event.name') === 'edge.lease.denied' && attr(r, '0trust.reason') === 'lease_required'));
      const ts = otlpLogs.find((r) => attr(r, 'event.name') === 'edge.turnstile.lease');
      assert.equal(attr(ts, '0trust.outcome'), 'fail');
      assert.equal(attr(ts, '0trust.reason'), 'expired');
      assert.doesNotMatch(JSON.stringify(otlpLogs), /secret-turnstile-token|alice@example\.com|ts-secret|c2VjcmV0/);
    });

    it('reports the lease gate as disabled on page loads only for the verified E2E service token', async () => {
      const keyPair = (await crypto.subtle.generateKey(
        { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
        true,
        ['sign', 'verify']
      )) as CryptoKeyPair;
      const publicJwk = (await crypto.subtle.exportKey('jwk', keyPair.publicKey)) as JsonWebKey;
      globalThis.fetch = (async (input: string | URL | Request) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url === `https://${teamDomain}/cdn-cgi/access/certs`) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return new Response('{}', { status: 200 });
      }) as typeof fetch;

      const env: Env = {
        CF_ACCESS_TEAM_DOMAIN: teamDomain,
        CF_ACCESS_AUD: aud,
        LEASE_GATED_LABS: 'all',
        E2E_SERVICE_TOKEN_CLIENT_ID: 'e2e-client.access',
        LAB_LEASE: {
          idFromName: (name: string) => name,
          get: () => ({
            fetch: async () =>
              new Response('{"state":"available","isOwner":false,"retryAfterSec":0}', {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
              })
          })
        } as unknown as Env['LAB_LEASE']
      };

      const nowSec = Math.floor(Date.now() / 1000);
      const base = { iss: `https://${teamDomain}`, aud: [aud], exp: nowSec + 600 };
      const e2eJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'e2e-client.access' });
      const otherJwt = await signTestJwt(keyPair.privateKey, { ...base, common_name: 'other-client.access' });
      const userJwt = await signTestJwt(keyPair.privateKey, { ...base, email: 'alice@example.com', name: 'Alice' });
      const status = async (headers: Record<string, string>) => {
        const res = await worker.fetch(
          new Request('https://old-lab.0trust.dev/api/lease/sase-tunnel/status', { headers }),
          env
        );
        return { code: res.status, body: (await res.json()) as Record<string, unknown> };
      };

      const e2e = await status({ 'Cf-Access-Jwt-Assertion': e2eJwt });
      assert.equal(e2e.code, 200);
      assert.equal(e2e.body.enabled, false);

      for (const headers of [
        { 'Cf-Access-Jwt-Assertion': otherJwt },
        { 'Cf-Access-Jwt-Assertion': userJwt },
        // Spoofed header values must not be honoured
        { 'Cf-Access-Jwt-Assertion': userJwt, 'CF-Access-Client-Id': 'e2e-client.access' },
        { 'Cf-Access-Jwt-Assertion': 'not.a.jwt' }
      ]) {
        const r = await status(headers);
        if (r.code === 200) assert.equal(r.body.enabled, true);
        else assert.equal(r.code, 401);
      }
      const noAuth = await status({});
      assert.equal(noAuth.code, 401);
    });
  });

  describe('LabManifest visibility & router retention', () => {
    it('treats omitted visibility as public, filters private labs from public UI helper, and retains router targets for all labs', async () => {
      const { LIVE_LAB_MANIFESTS, isLabPublic } = await import('../../../src/contracts/labManifest.ts');
      const { buildLabRoutes } = await import('./index.ts');

      assert.equal(isLabPublic({}), true);
      assert.equal(isLabPublic({ visibility: 'public' }), true);
      assert.equal(isLabPublic({ visibility: 'private' }), false);

      const routes = buildLabRoutes({});
      assert.equal(routes.length, Object.keys(LIVE_LAB_MANIFESTS).length);
      for (const manifest of Object.values(LIVE_LAB_MANIFESTS)) {
        assert.ok(
          routes.some((r) => r.slug === manifest.id && r.apiPrefix === manifest.apiPrefix),
          `Expected router to preserve route for ${manifest.id}`
        );
      }
    });
  });

  describe('Workbench routing (lab.0trust.dev)', () => {
    it('routes lab.0trust.dev/agentic-ai to 0trust-agentic-ai-security.pages.dev and /api/agentic-ai/* to Cloud Run when set', async () => {
      const env: Env = {
        CLOUD_RUN_ORIGIN_AGENTIC_AI: 'https://agentic-ai-svc.a.run.app',
        LAB_ROUTER_SECRET: 'workbench-router-secret'
      };

      const spaRes = await worker.fetch(new Request('https://lab.0trust.dev/agentic-ai'), env);
      assert.equal(spaRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust-agentic-ai-security.pages.dev/');

      captured = null;
      const apiRes = await worker.fetch(
        new Request('https://lab.0trust.dev/api/agentic-ai/state', {
          headers: { 'X-Lab-Router-Secret': 'spoofed' }
        }),
        env
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://agentic-ai-svc.a.run.app/api/agentic-ai/state');
      assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'workbench-router-secret');
    });

    it('routes lab.0trust.dev/workforce-identity to 0trust-workforce-identity.pages.dev and /api/workforce-identity/* to Cloud Run when set', async () => {
      const env: Env = {
        CLOUD_RUN_ORIGIN_WORKFORCE_IDENTITY: 'https://workforce-identity-svc.a.run.app',
        LAB_ROUTER_SECRET: 'workbench-router-secret'
      };

      const spaRes = await worker.fetch(new Request('https://lab.0trust.dev/workforce-identity'), env);
      assert.equal(spaRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust-workforce-identity.pages.dev/');

      captured = null;
      const apiRes = await worker.fetch(
        new Request('https://lab.0trust.dev/api/workforce-identity/state', {
          headers: { 'X-Lab-Router-Secret': 'spoofed' }
        }),
        env
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://workforce-identity-svc.a.run.app/api/workforce-identity/state');
      assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'workbench-router-secret');
    });

    it('routes lab.0trust.dev/devsecops-supply-chain to 0trust-devsecops-supply-chain.pages.dev and /api/devsecops-supply-chain/* to Cloud Run when set', async () => {
      const env: Env = {
        CLOUD_RUN_ORIGIN_DEVSECOPS_SUPPLY_CHAIN: 'https://devsecops-svc.a.run.app',
        LAB_ROUTER_SECRET: 'workbench-router-secret'
      };

      const spaRes = await worker.fetch(new Request('https://lab.0trust.dev/devsecops-supply-chain'), env);
      assert.equal(spaRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust-devsecops-supply-chain.pages.dev/');

      captured = null;
      const apiRes = await worker.fetch(
        new Request('https://lab.0trust.dev/api/devsecops-supply-chain/grc/signoff', {
          method: 'POST',
          headers: { 'X-Lab-Router-Secret': 'spoofed' }
        }),
        env
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://devsecops-svc.a.run.app/api/devsecops-supply-chain/grc/signoff');
      assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'workbench-router-secret');
    });

    it('falls back to the Pages Functions origin for /api/devsecops-supply-chain/* while CLOUD_RUN_ORIGIN_DEVSECOPS_SUPPLY_CHAIN is empty', async () => {
      const apiRes = await worker.fetch(
        new Request('https://lab.0trust.dev/api/devsecops-supply-chain/state?session=s1'),
        { CLOUD_RUN_ORIGIN_DEVSECOPS_SUPPLY_CHAIN: '', LAB_ROUTER_SECRET: 'workbench-router-secret' }
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust-devsecops-supply-chain.pages.dev/api/devsecops-supply-chain/state?session=s1');
    });

    it('regression: legacy old-lab.0trust.dev routes are unchanged by the devsecops-supply-chain addition', async () => {
      const { LIVE_LAB_MANIFESTS } = await import('../../../src/contracts/labManifest.ts');
      const { buildLabRoutes } = await import('./index.ts');
      const legacySlugs = buildLabRoutes({}).map((r) => r.slug);
      assert.deepEqual(legacySlugs, Object.values(LIVE_LAB_MANIFESTS).map((m) => m.id));
      assert.equal(legacySlugs.length, 9);
      assert.ok(!legacySlugs.includes('devsecops-supply-chain'));
      assert.deepEqual(
        buildLabRoutes({}).find((r) => r.slug === 'devsecops-gatekeeper')?.pagesOrigin,
        'https://0trust-lab-devsecops-gatekeeper.pages.dev'
      );
      assert.deepEqual(
        buildLabRoutes({}).find((r) => r.slug === 'grc-compliance')?.pagesOrigin,
        'https://0trust-lab-grc-compliance.pages.dev'
      );

      captured = null;
      const legacyHostNewSlug = await worker.fetch(new Request('https://old-lab.0trust.dev/devsecops-supply-chain'), {});
      assert.equal(legacyHostNewSlug.status, 404);
      const legacyGatekeeper = await worker.fetch(new Request('https://old-lab.0trust.dev/devsecops-gatekeeper/'), {});
      assert.equal(legacyGatekeeper.status, 200);
      assert.equal(captured?.url, 'https://0trust-lab-devsecops-gatekeeper.pages.dev/');
    });

    it('routes lab.0trust.dev/sase-data-secops to 0trust-sase-data-secops.pages.dev and /api/sase-data-secops/* to Cloud Run when set', async () => {
      const env: Env = {
        CLOUD_RUN_ORIGIN_SASE_DATA_SECOPS: 'https://sase-svc.a.run.app',
        LAB_ROUTER_SECRET: 'workbench-router-secret'
      };
      const spaRes = await worker.fetch(new Request('https://lab.0trust.dev/sase-data-secops'), env);
      assert.equal(spaRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust-sase-data-secops.pages.dev/');

      captured = null;
      const apiRes = await worker.fetch(
        new Request('https://lab.0trust.dev/api/sase-data-secops/dlp/kyc', {
          method: 'POST',
          headers: { 'X-Lab-Router-Secret': 'spoofed' }
        }),
        env
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://sase-svc.a.run.app/api/sase-data-secops/dlp/kyc');
      assert.equal(new Headers(captured.init.headers).get('x-lab-router-secret'), 'workbench-router-secret');
    });

    it('falls back to the Pages Functions origin for /api/sase-data-secops/* while CLOUD_RUN_ORIGIN_SASE_DATA_SECOPS is empty', async () => {
      const apiRes = await worker.fetch(
        new Request('https://lab.0trust.dev/api/sase-data-secops/state?session=s1'),
        { CLOUD_RUN_ORIGIN_SASE_DATA_SECOPS: '', LAB_ROUTER_SECRET: 'workbench-router-secret' }
      );
      assert.equal(apiRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust-sase-data-secops.pages.dev/api/sase-data-secops/state?session=s1');
    });

    it('routes lab.0trust.dev/agent-federated-identity to its Pages project and /api/agent-federated-identity/* to Cloud Run when set, else the Pages fallback', async () => {
      const env: Env = { CLOUD_RUN_ORIGIN_AGENT_FEDERATED_IDENTITY: 'https://afi-svc.a.run.app', LAB_ROUTER_SECRET: 'workbench-router-secret' };
      const spaRes = await worker.fetch(new Request('https://lab.0trust.dev/agent-federated-identity'), env);
      assert.equal(spaRes.status, 200);
      assert.equal(captured?.url, 'https://0trust-agent-federated-identity.pages.dev/');
      captured = null;
      const apiRes = await worker.fetch(new Request('https://lab.0trust.dev/api/agent-federated-identity/agent/run', { method: 'POST', headers: { 'X-Lab-Router-Secret': 'spoofed' } }), env);
      assert.equal(apiRes.status, 200);
      assert.equal(captured?.url, 'https://afi-svc.a.run.app/api/agent-federated-identity/agent/run');
      assert.equal(new Headers(captured!.init.headers).get('x-lab-router-secret'), 'workbench-router-secret');
      captured = null;
      await worker.fetch(new Request('https://lab.0trust.dev/api/agent-federated-identity/state?session=s1'), { CLOUD_RUN_ORIGIN_AGENT_FEDERATED_IDENTITY: '', LAB_ROUTER_SECRET: 'workbench-router-secret' });
      assert.equal(captured?.url, 'https://0trust-agent-federated-identity.pages.dev/api/agent-federated-identity/state?session=s1');
      captured = null;
      assert.equal((await worker.fetch(new Request('https://old-lab.0trust.dev/agent-federated-identity'), {})).status, 404);
    });

    it('regression: legacy old-lab.0trust.dev routes are unchanged by the sase-data-secops addition', async () => {
      const { buildLabRoutes } = await import('./index.ts');
      const legacySlugs = buildLabRoutes({}).map((r) => r.slug);
      assert.equal(legacySlugs.length, 9);
      assert.ok(!legacySlugs.includes('sase-data-secops'));
      assert.equal(buildLabRoutes({}).find((r) => r.slug === 'sase-tunnel')?.pagesOrigin, 'https://0trust-lab-sase-tunnel.pages.dev');
      captured = null;
      const legacyHostNewSlug = await worker.fetch(new Request('https://old-lab.0trust.dev/sase-data-secops'), {});
      assert.equal(legacyHostNewSlug.status, 404);
    });

    it('isolates lab.0trust.dev from legacy lab slugs and keeps old-lab.0trust.dev untouched', async () => {
      const legacyOnNewHost = await worker.fetch(
        new Request('https://lab.0trust.dev/workforce-journey'),
        {}
      );
      assert.equal(legacyOnNewHost.status, 404);
      const body = (await legacyOnNewHost.json()) as { error: string; available_labs: string[] };
      assert.equal(body.error, 'LAB_ROUTE_NOT_FOUND');
      assert.deepEqual(body.available_labs, ['/agentic-ai', '/workforce-identity', '/devsecops-supply-chain', '/sase-data-secops', '/agent-federated-identity', '/ai-secops']);

      captured = null;
      const newLabOnLegacyHost = await worker.fetch(
        new Request('https://old-lab.0trust.dev/agentic-ai'),
        {}
      );
      assert.equal(newLabOnLegacyHost.status, 404);
    });

    it('proxies lab.0trust.dev/ and /assets/* to HUB_ORIGIN for the protected Consultant Hub', async () => {
      captured = null;
      const rootRes = await worker.fetch(new Request('https://lab.0trust.dev/'), {
        HUB_ORIGIN: 'https://0trust.dev'
      });
      assert.equal(rootRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust.dev/');

      captured = null;
      const assetRes = await worker.fetch(
        new Request('https://lab.0trust.dev/assets/index-abc.js'),
        { HUB_ORIGIN: 'https://0trust.dev' }
      );
      assert.equal(assetRes.status, 200);
      assert.ok(captured);
      assert.equal(captured.url, 'https://0trust.dev/assets/index-abc.js');
    });
  });
});

describe('workbench routes derived from the hub catalog', () => {
  it('match the routes that used to be listed by hand in the router', () => {
    const env: Env = {
      CLOUD_RUN_ORIGIN_AGENTIC_AI: 'https://agentic-ai.run.app/',
      CLOUD_RUN_ORIGIN_WORKFORCE_IDENTITY: '',
      CLOUD_RUN_ORIGIN_DEVSECOPS_SUPPLY_CHAIN: 'https://devsecops.run.app',
      CLOUD_RUN_ORIGIN_SASE_DATA_SECOPS: 'https://sase.run.app',
      CLOUD_RUN_ORIGIN_AGENT_FEDERATED_IDENTITY: 'https://agent-p2p.run.app',
      CLOUD_RUN_ORIGIN_AI_SECOPS: 'https://ai-secops.run.app'
    };
    assert.deepEqual(buildWorkbenchRoutes(env), [
      { slug: 'agentic-ai', apiPrefix: '/api/agentic-ai', pagesOrigin: 'https://0trust-agentic-ai-security.pages.dev', cloudRunOrigin: 'https://agentic-ai.run.app' },
      { slug: 'workforce-identity', apiPrefix: '/api/workforce-identity', pagesOrigin: 'https://0trust-workforce-identity.pages.dev', cloudRunOrigin: undefined },
      { slug: 'devsecops-supply-chain', apiPrefix: '/api/devsecops-supply-chain', pagesOrigin: 'https://0trust-devsecops-supply-chain.pages.dev', cloudRunOrigin: 'https://devsecops.run.app' },
      { slug: 'sase-data-secops', apiPrefix: '/api/sase-data-secops', pagesOrigin: 'https://0trust-sase-data-secops.pages.dev', cloudRunOrigin: 'https://sase.run.app' },
      { slug: 'agent-federated-identity', apiPrefix: '/api/agent-federated-identity', pagesOrigin: 'https://0trust-agent-federated-identity.pages.dev', cloudRunOrigin: 'https://agent-p2p.run.app' },
      { slug: 'ai-secops', apiPrefix: '/api/ai-secops', pagesOrigin: 'https://0trust-ai-secops.pages.dev', cloudRunOrigin: 'https://ai-secops.run.app' }
    ]);
  });
});

describe('upstreamServiceName', () => {
  it('matches the OTEL service.name each lab runs under', () => {
    assert.equal(upstreamServiceName('agentic-ai'), 'zerotrust-lab-agentic-ai');
    assert.equal(upstreamServiceName('workforce-identity'), 'zerotrust-lab-workforce-identity');
    assert.equal(upstreamServiceName('sase-data-secops'), 'zerotrust-lab-sase-data-secops');
    assert.equal(upstreamServiceName('devsecops-supply-chain'), 'zerotrust-lab-devsecops');
    assert.equal(upstreamServiceName('agent-federated-identity'), 'zerotrust-lab-agent-p2p');
    assert.equal(upstreamServiceName('ai-secops'), 'zerotrust-lab-ai-secops');
  });
});

describe('router JWKS and ES256 X-Lab-Router-Token', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('publishes public JWKs without private material and injects aud-scoped <=60s X-Lab-Router-Token upstream', async () => {
    const pair = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
    const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    const signingKeyJson = JSON.stringify({ ...privJwk, kid: 'router-k1' });

    const jwksRes = await worker.fetch(
      new Request('https://lab.0trust.dev/.well-known/router-jwks.json'),
      { LAB_ROUTER_SIGNING_KEY: signingKeyJson }
    );
    assert.equal(jwksRes.status, 200);
    const jwksBody = (await jwksRes.json()) as { keys: Array<Record<string, unknown>> };
    assert.equal(jwksBody.keys.length, 1);
    assert.equal(jwksBody.keys[0].kid, 'router-k1');
    assert.equal('d' in jwksBody.keys[0], false);

    let capturedHeaders: Headers | null = null;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://lab.0trust.dev/.well-known/router-jwks.json') {
        return new Response(JSON.stringify(jwksBody), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      capturedHeaders = new Headers(init?.headers);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const env: Env = {
      CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY: 'https://wf.a.run.app',
      LAB_ROUTER_SIGNING_KEY: signingKeyJson,
      LAB_ROUTER_SECRET: 'legacy-should-not-be-sent'
    };
    const res = await worker.fetch(
      new Request('https://old-lab.0trust.dev/api/workforce-journey/config', {
        headers: {
          'x-lab-router-token': 'spoofed.jwt.value',
          'x-lab-router-secret': 'spoofed-secret'
        }
      }),
      env
    );
    assert.equal(res.status, 200);
    assert.ok(capturedHeaders);
    assert.equal((capturedHeaders as Headers).get('x-lab-router-secret'), null);
    const token = (capturedHeaders as Headers).get('x-lab-router-token');
    assert.ok(token);
    assert.notEqual(token, 'spoofed.jwt.value');

    const verified = await verifyRouterToken({
      token,
      labSlug: 'workforce-journey',
      jwksUrl: 'https://lab.0trust.dev/.well-known/router-jwks.json'
    });
    assert.equal(verified.ok, true);
    assert.equal(verified.kid, 'router-k1');
  });
});
