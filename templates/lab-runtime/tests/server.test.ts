/**
 * Layer 1 Template: Server / Cloud Run Runtime & Input-Hardening Tests
 *
 * Copy into a lab repo's `tests/server.test.ts` and wire `createCloudRunApp`
 * (from `../server/app`) and `MemoryKvAdapter` / `FirestoreKvAdapter`
 * (from `../server/kvAdapter`).
 *
 * Runs with `tsx --test` or `node --test` (zero extra npm dependencies).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const MAX_JSON_BODY_BYTES = 64 * 1024;

/**
 * Reference request-hardening guard for lab API routes:
 * - Rejects bodies > 64KB with 413 PAYLOAD_TOO_LARGE
 * - Rejects malformed JSON with 400 INVALID_JSON
 * - Rejects missing session_id with 400 MISSING_SESSION_ID
 */
async function parseHardenedLabRequest(request: Request): Promise<
  | { ok: true; sessionId: string; body: Record<string, unknown> }
  | { ok: false; response: Response }
> {
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      response: Response.json({ error: 'PAYLOAD_TOO_LARGE', max_bytes: MAX_JSON_BODY_BYTES }, { status: 413 })
    };
  }

  let parsed: unknown;
  try {
    parsed = raw ? JSON.parse(raw) : {};
  } catch {
    return {
      ok: false,
      response: Response.json({ error: 'INVALID_JSON' }, { status: 400 })
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      response: Response.json({ error: 'INVALID_JSON_OBJECT' }, { status: 400 })
    };
  }

  const record = parsed as Record<string, unknown>;
  const headerSession = request.headers.get('x-session-id')?.trim();
  const bodySession = typeof record.session_id === 'string' ? record.session_id.trim() : '';
  const sessionId = headerSession || bodySession;

  if (!sessionId) {
    return {
      ok: false,
      response: Response.json({ error: 'MISSING_SESSION_ID' }, { status: 400 })
    };
  }

  return { ok: true, sessionId, body: record };
}

describe('Layer 1: Lab Runtime & Input Hardening', () => {
  it('rejects oversized JSON payloads (>64KB) with 413 PAYLOAD_TOO_LARGE', async () => {
    const oversized = JSON.stringify({ session_id: 's1', padding: 'x'.repeat(MAX_JSON_BODY_BYTES + 1) });
    const req = new Request('https://lab.0trust.dev/api/example/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversized
    });

    const result = await parseHardenedLabRequest(req);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.response.status, 413);
      assert.deepEqual(await result.response.json(), {
        error: 'PAYLOAD_TOO_LARGE',
        max_bytes: MAX_JSON_BODY_BYTES
      });
    }
  });

  it('rejects malformed JSON with 400 INVALID_JSON', async () => {
    const req = new Request('https://lab.0trust.dev/api/example/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': 's1' },
      body: '{"broken": '
    });

    const result = await parseHardenedLabRequest(req);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.response.status, 400);
      assert.deepEqual(await result.response.json(), { error: 'INVALID_JSON' });
    }
  });

  it('rejects missing session_id with 400 MISSING_SESSION_ID', async () => {
    const req = new Request('https://lab.0trust.dev/api/example/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ping' })
    });

    const result = await parseHardenedLabRequest(req);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.response.status, 400);
      assert.deepEqual(await result.response.json(), { error: 'MISSING_SESSION_ID' });
    }
  });
});
