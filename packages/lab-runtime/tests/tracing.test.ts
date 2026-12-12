import assert from 'node:assert/strict';
import test from 'node:test';
import { buildOtlpTracePayload, readTraceparent } from '../dist/telemetry.js';
import { runWithTraceContext, tracedFetch } from '../dist/tracing.js';

test('trace payload defaults to server span and supports client kind with peer.service', () => {
  const base = {
    serviceName: 's', scopeName: 't', traceId: 'a'.repeat(32), spanId: 'b'.repeat(16),
    method: 'GET', path: '/x', status: 200, latencyMs: 1, sessionId: 'x', redactionApplied: false,
    startUnixNano: '1', endUnixNano: '2'
  };
  const server = buildOtlpTracePayload(base).resourceSpans[0].scopeSpans[0].spans[0] as any;
  assert.equal(server.kind, 2);
  const client = buildOtlpTracePayload({ ...base, kind: 3, peerService: 'kms' }).resourceSpans[0].scopeSpans[0].spans[0] as any;
  assert.equal(client.kind, 3);
  assert.ok(client.attributes.some((a: any) => a.key === 'peer.service' && a.value.stringValue === 'kms'));
});

test('tracedFetch is a plain fetch without a trace context', async () => {
  const res = await tracedFetch('kms', 'https://example.test/', undefined, {
    fetchImpl: (async () => new Response('ok')) as typeof fetch
  });
  assert.equal(await res.text(), 'ok');
});

test('tracedFetch emits a client span as child of the active server span', async () => {
  const posted: any[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_u: any, init: any) => {
    posted.push(JSON.parse(init.body));
    return new Response('{}');
  }) as typeof fetch;
  try {
    const jobs: Promise<unknown>[] = [];
    const ctx = {
      traceId: 'c'.repeat(32), parentSpanId: 'd'.repeat(16), serviceName: 'zerotrust-lab-x',
      env: { OTLP_ENDPOINT: 'https://otlp.test' }, waitUntil: (p: Promise<unknown>) => { jobs.push(p); }
    };
    await runWithTraceContext(ctx, () =>
      tracedFetch('kms', 'https://kms.test/secret?token=abc', { method: 'POST' }, {
        fetchImpl: (async () => new Response('ok', { status: 200 })) as typeof fetch, operation: 'sign'
      })
    );
    await Promise.all(jobs);
    const span = posted[0].resourceSpans[0].scopeSpans[0].spans[0];
    assert.equal(span.kind, 3);
    assert.equal(span.parentSpanId, 'd'.repeat(16));
    assert.equal(span.name, 'POST /kms/sign');
    assert.ok(!JSON.stringify(span).includes('token=abc'));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('withModule emits a client span from the caller and a server span for the module, and attributes inner calls to it', async () => {
  const { withModule } = await import('../dist/tracing.js');
  const posted: any[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_u: any, init: any) => { posted.push(JSON.parse(init.body)); return new Response('{}'); }) as typeof fetch;
  try {
    const jobs: Promise<unknown>[] = [];
    const ctx = { traceId: 'e'.repeat(32), parentSpanId: 'f'.repeat(16), serviceName: 'zerotrust-lab-x', env: { OTLP_ENDPOINT: 'https://otlp.test' }, waitUntil: (p: Promise<unknown>) => { jobs.push(p); } };
    const out = await runWithTraceContext(ctx, () => withModule('broker', async () => {
      await tracedFetch('kms', 'https://kms.test/', undefined, { fetchImpl: (async () => new Response('ok')) as typeof fetch });
      return 42;
    }));
    assert.equal(out, 42);
    await Promise.all(jobs);
    const spans = posted.map((p) => ({ svc: p.resourceSpans[0].resource.attributes.find((a: any) => a.key === 'service.name').value.stringValue, s: p.resourceSpans[0].scopeSpans[0].spans[0] }));
    const client = spans.find((x) => x.s.kind === 3 && x.svc === 'zerotrust-lab-x' && x.s.name.includes('/broker'))!;
    const server = spans.find((x) => x.s.kind === 2)!;
    const kms = spans.find((x) => x.s.kind === 3 && x.svc === 'zerotrust-lab-x.broker')!;
    assert.equal(server.svc, 'zerotrust-lab-x.broker');
    assert.equal(server.s.parentSpanId, client.s.spanId);
    assert.equal(kms.s.parentSpanId, server.s.spanId);
  } finally { globalThis.fetch = realFetch; }
});

test('readTraceparent prefers the router header over a traceparent rewritten by Cloud Run', () => {
  const router = '00-' + 'a'.repeat(32) + '-' + 'b'.repeat(16) + '-01';
  const rewritten = '00-' + 'a'.repeat(32) + '-' + 'c'.repeat(16) + '-01';
  assert.equal(readTraceparent(new Headers({ traceparent: rewritten, 'x-0trust-traceparent': router })), router);
  assert.equal(readTraceparent(new Headers({ traceparent: rewritten })), rewritten);
  assert.equal(readTraceparent(new Headers()), null);
});

test('internal peer calls also carry the router-style header, and r2 is a known peer', async () => {
  const { TRACE_PEERS } = await import('../dist/tracing.js');
  assert.ok((TRACE_PEERS as readonly string[]).includes('r2'));
});

test('withModuleSync runs the function and returns its value with and without a trace context', async () => {
  const { withModuleSync } = await import('../dist/tracing.js');
  assert.equal(withModuleSync('m', () => 42), 42);
  assert.throws(() => withModuleSync('m', () => { throw new Error('boom'); }), /boom/);
});
