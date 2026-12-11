import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
// @ts-expect-error plain ESM
import { collect } from '../services/collector/src/collect.mjs';
// @ts-expect-error plain ESM
import { normalizeEntraEvent } from '../services/collector/src/entra.mjs';
// @ts-expect-error plain ESM
import { buildPayload } from '../services/collector/src/otlp.mjs';
// @ts-expect-error plain ESM
import { handleCollect, handleProcess } from '../services/collector/src/server.mjs';

const SALT = 'test-salt';
const entraRow = { id: 'abc', createdDateTime: '2026-12-11T10:00:00Z', appDisplayName: 'Lab hub', userPrincipalName: 'visitor@example.com', status: { errorCode: 50126, failureReason: 'Invalid username or password' }, location: { countryOrRegion: 'MY' }, ipAddress: '203.0.113.9' };

describe('collector', () => {
  it('normalizes Entra sign-ins without email or IP, with a stable pseudonym', () => {
    const e = normalizeEntraEvent(entraRow, SALT);
    assert.equal(e.outcome, 'failure');
    assert.equal(e.source, 'entra');
    assert.match(e.user, /^u_[0-9a-f]{12}$/);
    assert.doesNotMatch(JSON.stringify(e), /example\.com|203\.0\.113/);
    assert.equal(normalizeEntraEvent({ ...entraRow, status: { errorCode: 0 } }, SALT).outcome, 'success');
    assert.equal(normalizeEntraEvent({ ...entraRow, createdDateTime: 'x' }, SALT), null);
  });

  it('isolates sources: unconfigured sources skip, a failing source does not stop the others, and the heartbeat is complete', async () => {
    const env = { TELEMETRY_PSEUDONYM_SALT: SALT, ENTRA_TENANT_ID: 't', ENTRA_CLIENT_ID: 'c', ENTRA_CLIENT_SECRET: 's' };
    const fetchImpl = async (url: string) => {
      if (url.includes('login.microsoftonline.com')) return Response.json({ access_token: 'tok' });
      if (url.includes('graph.microsoft.com')) return Response.json({ value: [entraRow] });
      throw new Error('unexpected ' + url);
    };
    const records = await collect(env, fetchImpl as any, Date.parse('2026-12-11T10:05:00Z'));
    const runs = records.filter((r: any) => r.body.event === 'collector.run');
    assert.deepEqual(runs.map((r: any) => `${r.body.source}:${r.body.status}`), ['cloudflare_access:skipped', 'okta:skipped', 'entra:ok', 'billing:skipped', 'servicenow:skipped']);
    assert.equal(records.filter((r: any) => r.body.event === 'edge.signin').length, 1);
    const failing = await collect({ ...env }, (async () => new Response('no', { status: 500 })) as any);
    assert.equal(failing.find((r: any) => r.body.source === 'entra').body.status, 'failed');
  });

  it('skips sign-in sources when the pseudonym salt is missing, never emitting raw identities', async () => {
    const records = await collect({ ENTRA_TENANT_ID: 't', ENTRA_CLIENT_ID: 'c', ENTRA_CLIENT_SECRET: 's' }, (async () => { throw new Error('should not fetch'); }) as any);
    assert.ok(records.every((r: any) => r.body.event === 'collector.run'));
  });

  it('error text never carries tokens', async () => {
    const records = await collect({ TELEMETRY_PSEUDONYM_SALT: SALT, OKTA_ORG_URL: 'https://x.okta.com', OKTA_API_TOKEN: 'secret' }, (async () => { throw new Error('boom SSWS abc123 Bearer zzz'); }) as any);
    const run = records.find((r: any) => r.body.source === 'okta');
    assert.equal(run.body.status, 'failed');
    assert.doesNotMatch(run.body.error, /abc123|zzz/);
  });

  it('OTLP payload carries one record per event, JSON body, warn severity for failures', () => {
    const p = buildPayload([{ ts: 1700000000000, body: { event: 'edge.signin', outcome: 'failure', source: 'okta' } }, { ts: 1700000001000, body: { event: 'collector.run', status: 'ok', source: 'okta', count: 1 } }]);
    const recs = p.resourceLogs[0].scopeLogs[0].logRecords;
    assert.equal(recs.length, 2);
    assert.equal(recs[0].severityText, 'WARN');
    assert.equal(recs[1].severityText, 'INFO');
    assert.equal(p.resourceLogs[0].resource.attributes[0].value.stringValue, '0trust-collector');
    assert.equal(JSON.parse(recs[0].body.stringValue).event, 'edge.signin');
  });

  it('collect publishes batches of 100, process exports them, and a bad push body is a 400', async () => {
    const records = Array.from({ length: 250 }, (_, i) => ({ ts: i, body: { event: 'x' } }));
    const published: any[] = [];
    const out = await handleCollect({ PUBSUB_TOPIC: 'projects/p/topics/t' }, { collect: async () => records, publish: async (_t: string, m: any[]) => { published.push(...m); } });
    assert.deepEqual(out, { records: 250, messages: 3 });
    const data = Buffer.from(JSON.stringify(published[0])).toString('base64');
    assert.equal(await handleProcess({}, { message: { data } }, { exportLogs: async (_e: any, r: any[]) => r.length }), 100);
    await assert.rejects(() => handleProcess({}, {}, {}), (e: any) => e.status === 400);
    await assert.rejects(() => handleCollect({}, { collect: async () => [] }), /PUBSUB_TOPIC/);
  });
});
