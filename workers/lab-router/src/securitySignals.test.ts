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
    const p = buildSecurityLogPayload({ ENVIRONMENT: 'production' }, { name: 'e2e.bypass', outcome: 'lease_skipped', severity: 'critical', lab: 'sase-tunnel', path: '/api/sase-tunnel/x?token=abc123', attrs: { 'e2e.outside_ci': true } });
    const rec = p.resourceLogs[0].scopeLogs[0].logRecords[0];
    assert.equal(rec.severityText, 'FATAL');
    assert.equal(attr(rec, 'event.name'), 'edge.e2e.bypass');
    assert.equal(attr(rec, '0trust.lab_slug'), 'sase-tunnel');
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
