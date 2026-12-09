import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
// @ts-expect-error plain ESM script
import { buildLogsPayload, normalizeAccessEvent, normalizeOktaEvent, pseudonym, run } from '../scripts/telemetry/signin-poller.mjs';

const SALT = 'test-salt';
const accessRow = { created_at: '2026-12-09T10:00:00Z', ray_id: 'abc123', app_domain: 'new-lab.0trust.dev', connection: 'okta', action: 'login', allowed: true, user_email: 'Kok@Example.com', ip_address: '203.0.113.9' };
const oktaEvent = { uuid: 'u-1', published: '2026-12-09T10:01:00.000Z', eventType: 'user.session.start', outcome: { result: 'FAILURE', reason: 'INVALID_CREDENTIALS' }, actor: { alternateId: 'kok@example.com' }, client: { ipAddress: '198.51.100.7', geographicalContext: { country: 'Malaysia' } }, target: [{ type: 'AppInstance', displayName: 'Cloudflare Access' }] };

describe('sign-in poller', () => {
  it('pseudonyms are stable, case-insensitive and salted', () => {
    assert.equal(pseudonym(SALT, 'Kok@Example.com'), pseudonym(SALT, 'kok@example.com'));
    assert.notEqual(pseudonym(SALT, 'kok@example.com'), pseudonym('other', 'kok@example.com'));
    assert.match(pseudonym(SALT, 'x@y.z'), /^u_[0-9a-f]{12}$/);
  });
  it('normalizes Access and Okta events without email or ip', () => {
    const a = normalizeAccessEvent(accessRow, SALT);
    assert.equal(a.outcome, 'success');
    assert.equal(a.app, 'new-lab.0trust.dev');
    const o = normalizeOktaEvent(oktaEvent, SALT);
    assert.equal(o.outcome, 'failure');
    assert.equal(o.country, 'Malaysia');
    assert.equal(a.user, o.user, 'the same person has the same pseudonym across sources');
    assert.doesNotMatch(JSON.stringify([a, o]), /example\.com|203\.0\.113|198\.51\.100/);
  });
  it('skips rows with a bad timestamp', () => {
    assert.equal(normalizeAccessEvent({ ...accessRow, created_at: 'nope' }, SALT), null);
  });
  it('payload is deterministic so overlapping runs produce identical records', () => {
    const ev = [normalizeAccessEvent(accessRow, SALT)];
    assert.deepEqual(buildLogsPayload(ev), buildLogsPayload(ev));
  });
  it('run exports events from both sources, paginates Okta, and never leaks identities or tokens', async () => {
    const posted: any[] = [];
    const calls: string[] = [];
    const fetchImpl = async (url: string, init?: RequestInit) => {
      calls.push(url);
      if (url.startsWith('https://api.cloudflare.com/')) return Response.json({ success: true, result: [accessRow] });
      if (url === 'https://dev-1.okta.com/api/v1/logs?after=2') return Response.json([{ ...oktaEvent, uuid: 'u-2' }]);
      if (url.startsWith('https://dev-1.okta.com/api/v1/logs?') ) return new Response(JSON.stringify([oktaEvent]), { status: 200, headers: { link: '<https://dev-1.okta.com/api/v1/logs?after=2>; rel="next"' } });
      if (url === 'https://otlp.test/otlp/v1/logs') { posted.push(JSON.parse(String(init?.body))); return new Response(null, { status: 204 }); }
      throw new Error(`unexpected ${url}`);
    };
    const env = { TELEMETRY_PSEUDONYM_SALT: SALT, OTLP_ENDPOINT: 'https://otlp.test/otlp', OTLP_AUTH_HEADER: 'Basic x', CF_ACCOUNT_ID: 'acct', CF_ACCESS_AUDIT_TOKEN: 'cf-secret-token', OKTA_ORG_URL: 'https://dev-1.okta.com', OKTA_API_TOKEN: 'okta-secret-token' };
    const out = await run(env, fetchImpl as any, Date.parse('2026-12-09T10:05:00Z'));
    assert.equal(out.events, 3);
    assert.deepEqual(out.meta.map((m: any) => [m.source, m.status, m.count]), [['cloudflare_access', 'ok', 1], ['okta', 'ok', 2]]);
    const wire = JSON.stringify(posted);
    assert.doesNotMatch(wire, /cf-secret-token|okta-secret-token|example\.com|203\.0\.113|198\.51\.100/);
    assert.equal(posted[0].resourceLogs[0].scopeLogs[0].logRecords.length, 5, '3 sign-ins + 2 health records');
  });
  it('skips sources without credentials and reports it, and fails only when export fails', async () => {
    const posted: any[] = [];
    const ok = async (_u: string, init?: RequestInit) => { posted.push(JSON.parse(String(init?.body))); return new Response(null, { status: 204 }); };
    const out = await run({ TELEMETRY_PSEUDONYM_SALT: SALT, OTLP_ENDPOINT: 'https://otlp.test/otlp', OTLP_AUTH_HEADER: 'Basic x' }, ok as any);
    assert.deepEqual(out.meta.map((m: any) => m.status), ['skipped', 'skipped']);
    const noSalt = await run({ OTLP_ENDPOINT: 'https://otlp.test/otlp', OTLP_AUTH_HEADER: 'Basic x' }, ok as any);
    assert.match(noSalt.meta[0].detail, /SALT/);
    await assert.rejects(run({ TELEMETRY_PSEUDONYM_SALT: SALT, OTLP_ENDPOINT: 'https://otlp.test/otlp', OTLP_AUTH_HEADER: 'Basic x' }, (async () => new Response('no', { status: 401 })) as any), /OTLP export failed/);
  });
  it('a failing source is reported as an error with the token scrubbed, not thrown', async () => {
    const fetchImpl = async (url: string) => (url.startsWith('https://api.cloudflare.com/') ? new Response('x', { status: 403 }) : new Response(null, { status: 204 }));
    const out = await run({ TELEMETRY_PSEUDONYM_SALT: SALT, OTLP_ENDPOINT: 'https://otlp.test/otlp', OTLP_AUTH_HEADER: 'Basic x', CF_ACCOUNT_ID: 'a', CF_ACCESS_AUDIT_TOKEN: 't' }, fetchImpl as any);
    assert.equal(out.meta[0].status, 'error');
    assert.match(out.meta[0].detail, /403/);
  });
});
