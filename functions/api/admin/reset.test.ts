import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost, type ResetAdminEnv } from './reset.ts';

interface CapturedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
}

async function generateTestServiceAccountPem(): Promise<string> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['sign', 'verify']
  );
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
  const b64 = Buffer.from(pkcs8).toString('base64');
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;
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

  it('returns 200 dry-run when neither Firestore nor STATE_KV is configured', async () => {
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

  it('writes canonical baseline and 7d-TTL reset epoch to Firestore via WebCrypto SA JWT and dual-writes STATE_KV without leaking secrets', async () => {
    const privateKeyPem = await generateTestServiceAccountPem();
    const mintedToken = 'ya29.mock-gcp-access-token-secret';

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const headersObj: Record<string, string> = {};
      new Headers(init?.headers).forEach((v, k) => {
        headersObj[k.toLowerCase()] = v;
      });
      captured.push({
        url,
        method: init?.method || 'GET',
        headers: headersObj,
        body: String(init?.body || '')
      });

      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: mintedToken }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response(JSON.stringify({ name: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as typeof fetch;

    const kvWrites: Array<{ key: string; value: string; ttl?: number }> = [];
    const env: ResetAdminEnv = {
      RESET_WEBHOOK_SECRET: 'reset-secret-prod',
      GCP_PROJECT_ID: 'zerotrust-prod-123',
      FIRESTORE_COLLECTION: 'kv_state',
      GCP_SERVICE_ACCOUNT_JSON: JSON.stringify({
        client_email: 'reset-sa@zerotrust-prod-123.iam.gserviceaccount.com',
        private_key: privateKeyPem
      }),
      STATE_KV: {
        get: async () => null,
        put: async (key, value, opts) => {
          kvWrites.push({ key, value, ttl: opts?.expirationTtl });
        }
      }
    };

    const res = await onRequestPost({
      request: new Request('https://0trust.dev/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: 'Bearer reset-secret-prod' }
      }),
      env
    });

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const responseText = await res.text();
    const body = JSON.parse(responseText) as {
      status: string;
      firestore_updated: boolean;
      kv_updated: boolean;
      storage_mode: string;
    };

    assert.equal(body.status, 'RESET_COMPLETE');
    assert.equal(body.firestore_updated, true);
    assert.equal(body.kv_updated, true);
    assert.equal(body.storage_mode, 'firestore+kv');

    // Zero secrets/tokens/PEMs in response
    assert.ok(!responseText.includes('reset-secret-prod'));
    assert.ok(!responseText.includes(mintedToken));
    assert.ok(!responseText.includes('PRIVATE KEY'));

    // 1 OAuth2 token exchange + 2 Firestore PATCH writes
    assert.equal(captured.length, 3);
    assert.equal(captured[0].url, 'https://oauth2.googleapis.com/token');
    assert.match(captured[0].body, /grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer/);

    const canonicalReq = captured[1];
    assert.equal(canonicalReq.method, 'PATCH');
    assert.equal(
      canonicalReq.url,
      'https://firestore.googleapis.com/v1/projects/zerotrust-prod-123/databases/(default)/documents/kv_state/hub%3Aplayground%253Av1%253Acanonical'
    );
    assert.equal(canonicalReq.headers['authorization'], `Bearer ${mintedToken}`);
    const canonicalDoc = JSON.parse(canonicalReq.body);
    assert.equal(canonicalDoc.fields.labSlug.stringValue, 'hub');
    assert.deepEqual(canonicalDoc.fields.expireAt, { nullValue: null });

    const epochReq = captured[2];
    assert.equal(epochReq.method, 'PATCH');
    assert.equal(
      epochReq.url,
      'https://firestore.googleapis.com/v1/projects/zerotrust-prod-123/databases/(default)/documents/kv_state/hub%3Aplayground%253Av1%253Areset-epoch'
    );
    const epochDoc = JSON.parse(epochReq.body);
    assert.equal(epochDoc.fields.labSlug.stringValue, 'hub');
    assert.ok(typeof epochDoc.fields.expireAt.timestampValue === 'string');

    // Legacy STATE_KV dual-write preserved
    assert.equal(kvWrites.length, 2);
    assert.equal(kvWrites[0].key, 'playground:v1:canonical');
    assert.equal(kvWrites[1].key, 'playground:v1:reset-epoch');
    assert.equal(kvWrites[1].ttl, 604800);
  });

  it('rejects mismatched-length and same-length invalid tokens with 401 and logs sanitized Firestore errors', async () => {
    const env: ResetAdminEnv = {
      RESET_WEBHOOK_SECRET: 'exact-secret-123',
      GCP_PROJECT_ID: 'zerotrust-prod-123',
      GCP_ACCESS_TOKEN: 'ya29.leaked-access-token'
    };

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

    const originalConsoleError = console.error;
    const loggedErrors: string[] = [];
    console.error = (...args: unknown[]) => {
      loggedErrors.push(args.map(String).join(' '));
    };

    globalThis.fetch = (async () => {
      throw new Error('Upstream failed with Bearer ya29.leaked-access-token and eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzYSJ9.SECRET_SIG_123');
    }) as typeof fetch;

    try {
      const resErr = await onRequestPost({
        request: new Request('https://0trust.dev/api/admin/reset', {
          method: 'POST',
          headers: { Authorization: 'Bearer exact-secret-123' }
        }),
        env
      });
      assert.equal(resErr.status, 502);
      assert.equal(loggedErrors.length, 1);
      assert.ok(!loggedErrors[0].includes('ya29.leaked-access-token'));
      assert.ok(!loggedErrors[0].includes('SECRET_SIG_123'));
      assert.ok(loggedErrors[0].includes('***REDACTED***'));
    } finally {
      console.error = originalConsoleError;
    }
  });
});
