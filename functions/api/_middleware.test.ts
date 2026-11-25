import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest, resolveServiceName, type EdgeMiddlewareEnv } from './_middleware.ts';

interface CapturedOtlpCall {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

describe('functions/api/_middleware.ts OTLP observability', () => {
  const originalFetch = globalThis.fetch;
  let otlpCalls: CapturedOtlpCall[] = [];

  beforeEach(() => {
    otlpCalls = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const hdrs = new Headers(init?.headers);
      const headerMap: Record<string, string> = {};
      hdrs.forEach((v, k) => {
        headerMap[k.toLowerCase()] = v;
      });
      otlpCalls.push({
        url,
        headers: headerMap,
        body: JSON.parse(String(init?.body || '{}')) as Record<string, unknown>
      });
      return new Response(null, { status: 200 });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('resolves service.name with OTEL_SERVICE_NAME > LAB_SLUG > 0trust-dev-edge precedence', () => {
    assert.equal(
      resolveServiceName({ OTEL_SERVICE_NAME: 'custom-svc', LAB_SLUG: 'agentic-transaction' }),
      'custom-svc'
    );
    assert.equal(resolveServiceName({ LAB_SLUG: 'workforce-journey' }), 'zerotrust-lab-workforce-journey');
    assert.equal(resolveServiceName({}), '0trust-dev-edge');
  });

  it('exports both /v1/traces and /v1/logs with correlated traceId/spanId and strict redaction', async () => {
    const env: EdgeMiddlewareEnv = {
      ENVIRONMENT: 'production',
      OTLP_ENDPOINT: 'https://otlp-gateway-prod-ap-southeast-1.grafana.net/otlp/',
      OTLP_AUTH_HEADER: 'Basic dGVzdDpnbGNfdG9rZW4=',
      LAB_SLUG: 'agentic-transaction'
    };

    const waitUntilPromises: Promise<unknown>[] = [];
    const req = new Request(
      'https://0trust.dev/api/agentic-transaction/mcp/call?token=secret123&session=sess_abc',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyMSJ9.SUPER_SECRET_SIG',
          Cookie: 'session_cookie=supersecret',
          'CF-Connecting-IP': '203.0.113.42',
          traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'
        }
      }
    );

    const res = await onRequest({
      request: req,
      env,
      next: async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        }),
      waitUntil: (p) => waitUntilPromises.push(p)
    });

    assert.equal(res.status, 403);
    await Promise.all(waitUntilPromises);

    assert.equal(otlpCalls.length, 2);
    const traceCall = otlpCalls.find((c) => c.url.endsWith('/v1/traces'));
    const logCall = otlpCalls.find((c) => c.url.endsWith('/v1/logs'));
    assert.ok(traceCall);
    assert.ok(logCall);

    assert.equal(traceCall.headers['authorization'], 'Basic dGVzdDpnbGNfdG9rZW4=');
    assert.equal(logCall.headers['authorization'], 'Basic dGVzdDpnbGNfdG9rZW4=');

    const traceJson = JSON.stringify(traceCall.body);
    const logJson = JSON.stringify(logCall.body);

    // Ensure zero PII/credentials leaked
    for (const serialized of [traceJson, logJson]) {
      assert.ok(!serialized.includes('SUPER_SECRET_SIG'));
      assert.ok(!serialized.includes('secret123'));
      assert.ok(!serialized.includes('session_cookie'));
      assert.ok(!serialized.includes('203.0.113.42'));
      assert.ok(!serialized.includes('?token='));
    }

    const resourceSpans = (traceCall.body as any).resourceSpans[0];
    assert.equal(
      resourceSpans.resource.attributes.find((a: any) => a.key === 'service.name').value.stringValue,
      'zerotrust-lab-agentic-transaction'
    );
    const span = resourceSpans.scopeSpans[0].spans[0];
    assert.equal(span.traceId, '4bf92f3577b34da6a3ce929d0e0e4736');
    assert.equal(span.parentSpanId, '00f067aa0ba902b7');
    assert.equal(
      span.attributes.find((a: any) => a.key === 'http.target').value.stringValue,
      '/api/agentic-transaction/mcp/call'
    );
    assert.equal(
      span.attributes.find((a: any) => a.key === '0trust.redaction_applied').value.boolValue,
      true
    );

    const logRecord = (logCall.body as any).resourceLogs[0].scopeLogs[0].logRecords[0];
    assert.equal(logRecord.traceId, span.traceId);
    assert.equal(logRecord.spanId, span.spanId);
    assert.equal(logRecord.severityText, 'WARN');
    assert.equal(logRecord.severityNumber, 13);
    assert.equal(
      logRecord.attributes.find((a: any) => a.key === 'http.status_code').value.intValue,
      403
    );
  });

  it('maps HTTP status codes to OTLP severity (200->INFO/9, 401->WARN/13, 502->ERROR/17)', async () => {
    const env: EdgeMiddlewareEnv = {
      OTLP_ENDPOINT: 'https://otlp.example.com/otlp'
    };

    const cases = [
      { status: 200, expectedText: 'INFO', expectedNum: 9 },
      { status: 401, expectedText: 'WARN', expectedNum: 13 },
      { status: 502, expectedText: 'ERROR', expectedNum: 17 }
    ];

    for (const c of cases) {
      otlpCalls = [];
      const waits: Promise<unknown>[] = [];
      await onRequest({
        request: new Request('https://0trust.dev/api/health'),
        env,
        next: async () => new Response('ok', { status: c.status }),
        waitUntil: (p) => waits.push(p)
      });
      await Promise.all(waits);

      const logCall = otlpCalls.find((call) => call.url.endsWith('/v1/logs'));
      assert.ok(logCall);
      const logRecord = (logCall.body as any).resourceLogs[0].scopeLogs[0].logRecords[0];
      assert.equal(logRecord.severityText, c.expectedText);
      assert.equal(logRecord.severityNumber, c.expectedNum);
    }
  });

  it('does not fail request when OTLP_ENDPOINT is unreachable', async () => {
    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;

    const waits: Promise<unknown>[] = [];
    const res = await onRequest({
      request: new Request('https://0trust.dev/api/health'),
      env: { OTLP_ENDPOINT: 'https://otlp.example.com/otlp' },
      next: async () => new Response(JSON.stringify({ healthy: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      waitUntil: (p) => waits.push(p)
    });

    assert.equal(res.status, 200);
    await assert.doesNotReject(Promise.all(waits));
  });
});
