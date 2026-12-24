import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assessE2eBypass, buildSecurityLogPayload, exportSecurityEvent, turnstileOutcome } from './securitySignals.ts';

const attr = (rec: any, key: string) => { const v = rec.attributes.find((a: any) => a.key === key)?.value; return v && (v.stringValue ?? v.intValue ?? v.boolValue); };
const withCf = (headers: Record<string, string>, cf?: { asn?: number; country?: string }) => {
  const r = new Request('https://lab.0trust.dev/api/x', { method: 'POST', headers });
  if (cf) Object.defineProperty(r, 'cf', { value: cf });
  return r;
};

describe('turnstileOutcome', () => {
  it('maps verification results to pass, fail and error with a reason', () => {
    assert.deepEqual(turnstileOutcome({ ok: true }), { outcome: 'pass', reason: 'verified' });
    assert.deepEqual(turnstileOutcome({ ok: false, errorCode: 'TURNSTILE_TOKEN_MISSING' }), { outcome: 'fail', reason: 'missing' });
    assert.deepEqual(turnstileOutcome({ ok: false, errorCode: 'TURNSTILE_VERIFICATION_FAILED', errorCodes: ['timeout-or-duplicate'] }), { outcome: 'fail', reason: 'expired' });
    assert.deepEqual(turnstileOutcome({ ok: false, errorCode: 'TURNSTILE_VERIFICATION_FAILED', errorCodes: ['invalid-input-response'] }), { outcome: 'fail', reason: 'invalid' });
    assert.deepEqual(turnstileOutcome({ ok: false, errorCode: 'TURNSTILE_UPSTREAM_ERROR' }), { outcome: 'error', reason: 'upstream_error' });
  });
});

describe('assessE2eBypass', () => {
  it('is critical without a CI run id (the token was used outside the workflow)', () => {
    const a = assessE2eBypass(withCf({}, { asn: 8075 }), {});
    assert.equal(a.severity, 'critical');
    assert.equal(a.attrs['e2e.outside_ci'], true);
    assert.equal(a.attrs['e2e.ci_run_id_present'], false);
  });
  it('treats a malformed run id as missing', () => {
    assert.equal(assessE2eBypass(withCf({ 'X-CI-Run-Id': 'abc; drop' }, { asn: 8075 }), {}).severity, 'critical');
  });
  it('is info with a numeric run id from an expected network', () => {
    const a = assessE2eBypass(withCf({ 'X-CI-Run-Id': '1234567890' }, { asn: 8075, country: 'US' }), {});
    assert.equal(a.severity, 'info');
    assert.equal(a.attrs['e2e.ci_run_id'], '1234567890');
    assert.equal(a.attrs['e2e.network_expected'], true);
  });
  it('warns on an unexpected network and honours E2E_EXPECTED_ASNS', () => {
    assert.equal(assessE2eBypass(withCf({ 'X-CI-Run-Id': '1234567890' }, { asn: 13335 }), {}).severity, 'warn');
    assert.equal(assessE2eBypass(withCf({ 'X-CI-Run-Id': '1234567890' }, { asn: 13335 }), { E2E_EXPECTED_ASNS: '8075, 13335' }).severity, 'info');
  });
  it('does not guess when the network is unknown (local, tests)', () => {
    assert.equal(assessE2eBypass(withCf({ 'X-CI-Run-Id': '1234567890' }), {}).attrs['e2e.network_expected'], undefined);
  });
});

describe('security log payload and export', () => {
  it('carries structured attributes and never the client ip or a token', () => {
    const p = buildSecurityLogPayload({ ENVIRONMENT: 'production' }, { name: 'e2e.bypass', outcome: 'lease_skipped', severity: 'critical', lab: 'sase-data-secops', path: '/api/sase-data-secops/x?token=abc123', attrs: { 'e2e.outside_ci': true } });
    const rec = p.resourceLogs[0].scopeLogs[0].logRecords[0];
    assert.equal(rec.severityText, 'FATAL');
    assert.equal(attr(rec, 'event.name'), 'edge.e2e.bypass');
    assert.equal(attr(rec, '0trust.lab_slug'), 'sase-data-secops');
    assert.equal(attr(rec, 'e2e.outside_ci'), true);
    assert.doesNotMatch(JSON.stringify(p), /abc123|203\.0\.113/);
  });
  it('does nothing without an endpoint and never throws when the export fails', async () => {
    let calls = 0;
    const real = globalThis.fetch;
    globalThis.fetch = (async () => { calls++; throw new Error('down'); }) as typeof fetch;
    try {
      const pending: Promise<unknown>[] = [];
      exportSecurityEvent({}, { waitUntil: (p) => pending.push(p) }, { name: 'turnstile.lease', outcome: 'fail', severity: 'warn' });
      assert.equal(calls, 0);
      exportSecurityEvent({ OTLP_ENDPOINT: 'https://otlp.test/otlp', OTLP_AUTH_HEADER: 'Basic x' }, { waitUntil: (p) => pending.push(p) }, { name: 'turnstile.lease', outcome: 'fail', severity: 'warn' });
      await Promise.all(pending);
      assert.equal(calls, 1);
    } finally { globalThis.fetch = real; }
  });
});

describe('lease duration events (labDuration = ended - started)', () => {
  const makeDo = async (env: Record<string, string>) => {
    const { LabLeaseDO } = await import('./lease.ts');
    const store = new Map<string, unknown>();
    const doInstance = new LabLeaseDO({
      storage: {
        async get<T>(k: string) { return store.get(k) as T | undefined; },
        async put<T>(k: string, v: T) { store.set(k, v); },
        async delete(k: string) { return store.delete(k); }
      }
    }, env);
    const call = (path: string, token?: string) => doInstance.fetch(new Request(`https://lease.internal/${path}`, { method: 'POST', headers: token ? { 'X-Lease-Token': token } : undefined }));
    return { doInstance, store, call };
  };

  it('reports lease.ended with an anonymous id, duration and reason on release', async () => {
    const sent: any[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return new Response('{}'); }) as typeof fetch;
    try {
      const { call } = await makeDo({ OTLP_ENDPOINT: 'https://otlp.example/otlp' });
      const acquired = (await (await call('acquire?lab=agent-federated-identity')).json()) as { ownerToken: string; leaseId: string };
      assert.match(acquired.leaseId, /^[0-9a-f]{16}$/);
      assert.notEqual(acquired.leaseId, acquired.ownerToken);
      await call('release', acquired.ownerToken);
      const rec = sent[0].resourceLogs[0].scopeLogs[0].logRecords[0];
      assert.equal(attr(rec, 'event.name'), 'edge.lease.ended');
      assert.equal(attr(rec, '0trust.outcome'), 'released');
      assert.equal(attr(rec, '0trust.lab_slug'), 'agent-federated-identity');
      assert.equal(attr(rec, 'lease.id'), acquired.leaseId);
      assert.ok(Number(attr(rec, 'lease.duration_s')) <= 1);
      assert.equal(JSON.parse(rec.body.stringValue).lease_id, acquired.leaseId);
      assert.ok(!JSON.stringify(sent[0]).includes(acquired.ownerToken));
    } finally { globalThis.fetch = realFetch; }
  });

  it('reports lease.ended as expired from the alarm, capped at the lease length', async () => {
    const sent: any[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (_u: string, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body))); return new Response('{}'); }) as typeof fetch;
    try {
      const { doInstance, store, call } = await makeDo({ OTLP_ENDPOINT: 'https://otlp.example/otlp' });
      await call('acquire?lab=sase-data-secops&durationMs=300000');
      const lease = store.get('lease') as { acquiredAt: number; expiresAt: number };
      store.set('lease', { ...lease, acquiredAt: Date.now() - 400_000, expiresAt: Date.now() - 100_000 });
      await doInstance.alarm();
      assert.equal(store.has('lease'), false);
      const rec = sent[0].resourceLogs[0].scopeLogs[0].logRecords[0];
      assert.equal(attr(rec, '0trust.outcome'), 'expired');
      assert.equal(attr(rec, 'lease.duration_s'), 300);
      await doInstance.alarm();
      assert.equal(sent.length, 1, 'one end event per lease');
    } finally { globalThis.fetch = realFetch; }
  });

  it('sends nothing and still works when no endpoint is set', async () => {
    const { call } = await makeDo({});
    const a = (await (await call('acquire?lab=x')).json()) as { ownerToken: string };
    assert.equal(((await (await call('release', a.ownerToken)).json()) as { released: boolean }).released, true);
  });
});
