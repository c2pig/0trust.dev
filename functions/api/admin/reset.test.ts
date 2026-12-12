import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost, type ResetAdminEnv } from './reset.ts';

interface CapturedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
}

describe('functions/api/admin/reset.ts', () => {
  const originalFetch = globalThis.fetch;
  let captured: CapturedRequest[] = [];

  beforeEach(() => {
    captured = [];
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('returns 500 when RESET_WEBHOOK_SECRET is not configured (fail-closed)', async () => {
    const req = new Request('https://0trust.dev/api/admin/reset', {
      method: 'POST',
      headers: { Authorization: 'Bearer any-token' }
    });

    const res = await onRequestPost({ request: req, env: {} });
    assert.equal(res.status, 500);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const body = (await res.json()) as { error: string };
    assert.match(body.error, /RESET_WEBHOOK_SECRET/);
  });

  it('returns 401 when Authorization header is missing or invalid', async () => {
    const env: ResetAdminEnv = { RESET_WEBHOOK_SECRET: 'super-secret-reset-key' };

    const resMissing = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', { method: 'POST' }),
      env
    });
    assert.equal(resMissing.status, 401);

    const resBad = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: 'Bearer wrong-key' }
      }),
      env
    });
    assert.equal(resBad.status, 401);
    const bodyText = await resBad.text();
    assert.ok(!bodyText.includes('super-secret-reset-key'));
  });

  it('returns 200 dry-run when STATE_KV is not configured', async () => {
    const env: ResetAdminEnv = { RESET_WEBHOOK_SECRET: 'reset-secret-123' };

    const res = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: 'Bearer reset-secret-123' }
      }),
      env
    });

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const body = (await res.json()) as {
      status: string;
      firestore_updated: boolean;
      kv_updated: boolean;
      storage_mode: string;
      baseline: { selected_order_id: string };
    };
    assert.equal(body.status, 'RESET_COMPLETE');
    assert.equal(body.firestore_updated, false);
    assert.equal(body.kv_updated, false);
    assert.equal(body.storage_mode, 'dry-run');
    assert.equal(body.baseline.selected_order_id, 'ORD-1042');
  });

  it('dual-writes STATE_KV only, never calls GCP, and ignores any GCP env even if present', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      captured.push({ url: String(input), method: init?.method ?? 'GET', headers: {}, body: String(init?.body ?? '') });
      return new Response('{}', { status: 200 });
    }) as typeof fetch;

    const kvWrites: Array<{ key: string; value: string; ttl?: number }> = [];
    const env = {
      RESET_WEBHOOK_SECRET: 'reset-secret-prod',
      GCP_PROJECT_ID: 'zerotrust-prod-123',
      GCP_ACCESS_TOKEN: 'ya29.should-never-be-used',
      STATE_KV: {
        get: async () => null,
        put: async (key: string, value: string, opts?: { expirationTtl?: number }) => {
          kvWrites.push({ key, value, ttl: opts?.expirationTtl });
        }
      }
    } as ResetAdminEnv;

    const res = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: 'Bearer reset-secret-prod' }
      }),
      env
    });

    assert.equal(res.status, 200);
    const responseText = await res.text();
    const body = JSON.parse(responseText) as { status: string; firestore_updated: boolean; kv_updated: boolean; storage_mode: string };
    assert.equal(body.status, 'RESET_COMPLETE');
    assert.equal(body.firestore_updated, false);
    assert.equal(body.kv_updated, true);
    assert.equal(body.storage_mode, 'kv');
    assert.ok(!responseText.includes('reset-secret-prod'));
    assert.equal(captured.length, 0);

    assert.equal(kvWrites.length, 2);
    assert.equal(kvWrites[0].key, 'playground:v1:canonical');
    assert.equal(kvWrites[1].key, 'playground:v1:reset-epoch');
    assert.equal(kvWrites[1].ttl, 604800);
  });

  it('rejects mismatched-length and same-length invalid tokens with 401', async () => {
    const env: ResetAdminEnv = { RESET_WEBHOOK_SECRET: 'exact-secret-123' };

    const resShort = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: 'Bearer x' }
      }),
      env
    });
    assert.equal(resShort.status, 401);

    const resSameLen = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: 'Bearer exact-secret-999' }
      }),
      env
    });
    assert.equal(resSameLen.status, 401);
  });
});
