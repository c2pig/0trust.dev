import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest, resolveServiceName, type EdgeMiddlewareEnv } from './_middleware.ts';
import {
  buildOtlpLogPayload,
  buildOtlpTracePayload,
  redactAuthHeader,
  redactSensitiveStrings,
  sanitizeErrorMessage
} from './_telemetry.ts';
import { onRequestPost as resetOnRequestPost } from './admin/reset.ts';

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

  it('redacts non-JWT Bearer, Basic, and raw Authorization credentials in _telemetry and OTLP payloads', async () => {
    const cases = [
      { header: 'Bearer sk_live_secret123', expected: 'Bearer ***REDACTED***', secret: 'sk_live_secret123' },
      { header: 'Basic dXNlcjpwYXNzd29yZA==', expected: 'Basic ***REDACTED***', secret: 'dXNlcjpwYXNzd29yZA==' },
      { header: 'raw-secret-token-xyz', expected: '***REDACTED***', secret: 'raw-secret-token-xyz' }
    ];

    for (const c of cases) {
      otlpCalls = [];
      const waits: Promise<unknown>[] = [];
      const res = await onRequest({
        request: new Request('https://0trust.dev/api/health', {
          headers: { Authorization: c.header }
        }),
        env: { OTLP_ENDPOINT: 'https://otlp.example.com/otlp' },
        next: async () =>
          new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          }),
        waitUntil: (p) => waits.push(p)
      });
      await Promise.all(waits);

      const bodyText = await res.text();
      assert.ok(!bodyText.includes(c.secret));
      const body = JSON.parse(bodyText) as {
        _telemetry: { redacted_auth_header: string | null; redaction_applied: boolean };
      };
      assert.equal(body._telemetry.redacted_auth_header, c.expected);
      assert.equal(body._telemetry.redaction_applied, true);

      assert.equal(otlpCalls.length, 2);
      for (const call of otlpCalls) {
        assert.ok(!JSON.stringify(call.body).includes(c.secret));
      }
    }

    assert.deepEqual(redactAuthHeader(null), { redacted: null, changed: false });
    assert.deepEqual(redactAuthHeader('   '), { redacted: null, changed: false });
  });

  it('integration: wraps admin/reset.ts inside _middleware.ts without leaking RESET_WEBHOOK_SECRET', async () => {
    const waits: Promise<unknown>[] = [];
    const secret = 'reset-secret-integration-999';

    const res = await onRequest({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${secret}` }
      }),
      env: { OTLP_ENDPOINT: 'https://otlp.example.com/otlp' },
      next: async () =>
        resetOnRequestPost({
          request: new Request('https://0trust.dev/api/admin/reset', {
            method: 'POST',
            headers: { Authorization: `Bearer ${secret}` }
          }),
          env: { RESET_WEBHOOK_SECRET: secret }
        }),
      waitUntil: (p) => waits.push(p)
    });
    await Promise.all(waits);

    assert.equal(res.status, 200);
    const bodyText = await res.text();
    assert.ok(!bodyText.includes(secret));
    const body = JSON.parse(bodyText) as {
      status: string;
      _telemetry: { redacted_auth_header: string | null; redaction_applied: boolean };
    };
    assert.equal(body.status, 'RESET_COMPLETE');
    assert.equal(body._telemetry.redacted_auth_header, 'Bearer ***REDACTED***');
    assert.equal(body._telemetry.redaction_applied, true);

    assert.equal(otlpCalls.length, 2);
    for (const call of otlpCalls) {
      assert.ok(!JSON.stringify(call.body).includes(secret));
    }
  });

  it('strips content-length and content-encoding when rewriting JSON responses', async () => {
    const res = await onRequest({
      request: new Request('https://0trust.dev/api/state'),
      env: {},
      next: async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': '11',
            'Content-Encoding': 'gzip'
          }
        })
    });

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-length'), null);
    assert.equal(res.headers.get('content-encoding'), null);
    const body = (await res.json()) as { ok: boolean; _telemetry: unknown };
    assert.equal(body.ok, true);
    assert.ok(body._telemetry);
  });

  it('preserves null body on 204/205/304 responses without JSON parsing errors', async () => {
    for (const status of [204, 205, 304]) {
      const res = await onRequest({
        request: new Request('https://0trust.dev/api/ping'),
        env: {},
        next: async () => new Response(null, { status })
      });

      assert.equal(res.status, status);
      assert.equal(res.body, null);
      assert.ok(res.headers.get('traceparent'));
    }
  });

  it('emits 500 OTLP trace/log and returns INTERNAL_EDGE_ERROR when downstream throws', async () => {
    const waits: Promise<unknown>[] = [];
    const res = await onRequest({
      request: new Request('https://0trust.dev/api/crash'),
      env: { OTLP_ENDPOINT: 'https://otlp.example.com/otlp' },
      next: async () => {
        throw new Error('boom eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyIn0.SIG_SECRET_123');
      },
      waitUntil: (p) => waits.push(p)
    });
    await Promise.all(waits);

    assert.equal(res.status, 500);
    assert.ok(res.headers.get('traceparent'));
    const bodyText = await res.text();
    assert.ok(!bodyText.includes('SIG_SECRET_123'));
    const body = JSON.parse(bodyText) as { error: string; trace_id: string };
    assert.equal(body.error, 'INTERNAL_EDGE_ERROR');
    assert.match(body.trace_id, /^[0-9a-f]{32}$/);

    assert.equal(otlpCalls.length, 2);
    const traceCall = otlpCalls.find((c) => c.url.endsWith('/v1/traces'));
    const logCall = otlpCalls.find((c) => c.url.endsWith('/v1/logs'));
    assert.ok(traceCall && logCall);
    assert.ok(!JSON.stringify(traceCall.body).includes('SIG_SECRET_123'));
    assert.ok(!JSON.stringify(logCall.body).includes('SIG_SECRET_123'));

    const span = (traceCall.body as any).resourceSpans[0].scopeSpans[0].spans[0];
    assert.equal(span.status.code, 2);
    assert.equal(span.parentSpanId, undefined);

    const logRecord = (logCall.body as any).resourceLogs[0].scopeLogs[0].logRecords[0];
    assert.equal(logRecord.severityText, 'ERROR');
    assert.equal(logRecord.severityNumber, 17);
    const parsedLogBody = JSON.parse(logRecord.body.stringValue) as Record<string, unknown>;
    assert.equal(parsedLogBody.status, 500);
    assert.equal(parsedLogBody.redaction_applied, true);
    assert.ok('latency_ms' in parsedLogBody);
    assert.ok('method' in parsedLogBody);
    assert.ok('path' in parsedLogBody);
    assert.ok('trace_id' in parsedLogBody);
    assert.ok('span_id' in parsedLogBody);
  });

  it('only reports otlp_export as configured when OTLP_ENDPOINT is non-empty and waitUntil is a function', async () => {
    const resNoWaitUntil = await onRequest({
      request: new Request('https://0trust.dev/api/health'),
      env: { OTLP_ENDPOINT: 'https://otlp.example.com/otlp' },
      next: async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
    });
    const body1 = (await resNoWaitUntil.json()) as { _telemetry: { otlp_export: string } };
    assert.equal(body1._telemetry.otlp_export, 'in-lab-only');

    const resWhitespace = await onRequest({
      request: new Request('https://0trust.dev/api/health'),
      env: { OTLP_ENDPOINT: '   ' },
      next: async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }),
      waitUntil: () => {}
    });
    const body2 = (await resWhitespace.json()) as { _telemetry: { otlp_export: string } };
    assert.equal(body2._telemetry.otlp_export, 'in-lab-only');
  });

  it('redactSensitiveStrings() and sanitizeErrorMessage() scrub JWTs, Bearer/Basic, custom Authorization, PEM blocks, and query/JSON/colon secrets', () => {
    const secretJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiJ9.SuperSecretJwtSignature999';
    const secretPem =
      '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7\n-----END PRIVATE KEY-----';

    const raw = [
      `jwt=${secretJwt}`,
      'Bearer tok_live_secret_abc123XYZ',
      'Basic dXNlcjpzdXBlcnNlY3JldA==',
      'Authorization: ApiKey custom-auth-secret-999',
      secretPem,
      'client_secret=cs_live_verysecret_42',
      'private_key=pk_secret_val',
      'id_token=id_tok_secret_1',
      'pwd=super_pwd',
      '{"api_key":"ak_live_987654","password":"pw_secret_value"}',
      'token: colon_secret_456'
    ].join(' ');

    const result = redactSensitiveStrings(raw);
    assert.equal(result.changed, true);
    for (const leaked of [
      'SuperSecretJwtSignature999',
      'tok_live_secret_abc123XYZ',
      'dXNlcjpzdXBlcnNlY3JldA==',
      'custom-auth-secret-999',
      'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7',
      'cs_live_verysecret_42',
      'pk_secret_val',
      'id_tok_secret_1',
      'super_pwd',
      'ak_live_987654',
      'pw_secret_value',
      'colon_secret_456'
    ]) {
      assert.ok(!result.redacted.includes(leaked), `Expected secret to be redacted: ${leaked}`);
    }
    assert.ok(result.redacted.includes('***REDACTED_PEM***'));
    assert.ok(result.redacted.includes('Bearer ***REDACTED***'));
    assert.ok(result.redacted.includes('Basic ***REDACTED***'));
    assert.ok(result.redacted.includes('client_secret=***REDACTED***'));
    assert.ok(result.redacted.includes('"api_key":"***REDACTED***"'));
    assert.ok(result.redacted.includes('token: ***REDACTED***'));

    // Idempotent on already-redacted and clean strings
    const secondPass = redactSensitiveStrings(result.redacted);
    assert.equal(secondPass.changed, false);
    assert.equal(secondPass.redacted, result.redacted);
    assert.deepEqual(redactSensitiveStrings('healthy request'), {
      redacted: 'healthy request',
      changed: false
    });

    assert.equal(sanitizeErrorMessage(null), '');
    assert.equal(sanitizeErrorMessage(undefined), '');
    assert.equal(
      sanitizeErrorMessage(new Error('Failed with Bearer err_secret_777&token=tok_999')),
      'Failed with Bearer ***REDACTED***&token=***REDACTED***'
    );
  });

  it('scrubs non-JWT secrets in buildOtlpTracePayload, buildOtlpLogPayload, and middleware console.error', async () => {
    const rawError =
      'Upstream failed: Bearer secret_bearer_999 client_secret=cs_secret_111 {"password":"pw_secret_222"}';

    const tracePayload = buildOtlpTracePayload({
      serviceName: '0trust-dev-edge',
      scopeName: 'test',
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      spanId: '00f067aa0ba902b7',
      method: 'POST',
      path: '/api/crash',
      status: 500,
      latencyMs: 12,
      sessionId: 'sess-1',
      redactionApplied: false,
      startUnixNano: '1000',
      endUnixNano: '2000',
      errorMessage: rawError
    });
    const traceJson = JSON.stringify(tracePayload);
    assert.ok(!traceJson.includes('secret_bearer_999'));
    assert.ok(!traceJson.includes('cs_secret_111'));
    assert.ok(!traceJson.includes('pw_secret_222'));
    assert.equal(
      tracePayload.resourceSpans[0].scopeSpans[0].spans[0].attributes.find(
        (a: any) => a.key === '0trust.redaction_applied'
      )?.value.boolValue,
      true
    );

    const logPayload = buildOtlpLogPayload({
      serviceName: '0trust-dev-edge',
      scopeName: 'test',
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      spanId: '00f067aa0ba902b7',
      method: 'POST',
      path: '/api/crash?token=query_tok_secret',
      status: 500,
      latencyMs: 12,
      sessionId: 'sess-1',
      redactionApplied: false,
      endUnixNano: '2000',
      errorMessage: rawError
    });
    const logJson = JSON.stringify(logPayload);
    assert.ok(!logJson.includes('secret_bearer_999'));
    assert.ok(!logJson.includes('cs_secret_111'));
    assert.ok(!logJson.includes('pw_secret_222'));
    assert.ok(!logJson.includes('query_tok_secret'));

    const capturedErrors: string[] = [];
    const originalConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      capturedErrors.push(args.map((a) => String(a)).join(' '));
    };

    try {
      const waits: Promise<unknown>[] = [];
      const res = await onRequest({
        request: new Request('https://0trust.dev/api/crash'),
        env: { OTLP_ENDPOINT: 'https://otlp.example.com/otlp' },
        next: async () => {
          throw new Error(rawError);
        },
        waitUntil: (p) => waits.push(p)
      });
      await Promise.all(waits);

      assert.equal(res.status, 500);
      assert.equal(capturedErrors.length, 1);
      assert.ok(!capturedErrors[0].includes('secret_bearer_999'));
      assert.ok(!capturedErrors[0].includes('cs_secret_111'));
      assert.ok(!capturedErrors[0].includes('pw_secret_222'));
      assert.ok(capturedErrors[0].includes('***REDACTED***'));
    } finally {
      console.error = originalConsoleError;
    }
  });
});

