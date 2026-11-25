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

  it('preserves incoming traceId with a new edgeSpanId and exports non-blocking OTLP span without secrets/PII', async () => {
    const otlpRequests: Array<{ url: string; headers: Headers; body: any }> = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/traces')) {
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

    await Promise.all(waitUntilPromises);
    assert.equal(otlpRequests.length, 1);
    const otlp = otlpRequests[0];
    assert.equal(otlp.url, 'https://otlp-gateway-prod-ap-southeast-1.grafana.net/otlp/v1/traces');
    assert.equal(otlp.headers.get('authorization'), 'Basic b3RscF90ZXN0OnRva2Vu');

    const serialized = JSON.stringify(otlp.body);
    assert.ok(!serialized.includes('RAW_SIG_MUST_NOT_LEAK'));
    assert.ok(!serialized.includes('router-secret-xyz'));
    assert.ok(!serialized.includes('b3RscF90ZXN0OnRva2Vu'));
    assert.ok(!serialized.includes('leak123'));
    assert.ok(!serialized.includes('secret_cookie'));
    assert.ok(!serialized.includes('198.51.100.10'));

    const resourceSpan = otlp.body.resourceSpans[0];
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
  });
});
