/**
 * Layer 2 Template: Domain API Route & Session-Isolation Tests
 *
 * Copy into a lab repo's `tests/api.test.ts` and import your lab's
 * `functions/api/<lab>/*` handlers against `MemoryKvAdapter`.
 *
 * Runs with `tsx --test` or `node --test` (zero extra npm dependencies).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** Minimal in-memory KV stub matching MemoryKvAdapter for standalone template execution. */
class TemplateMemoryKv {
  private readonly store = new Map<string, string>();
  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }
  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }
}

describe('Layer 2: Lab API Routes & Session Isolation', () => {
  it('isolates state across distinct session IDs in MemoryKvAdapter', async () => {
    const kv = new TemplateMemoryKv();

    await kv.put('session:alpha:state', JSON.stringify({ step: 2, owner: 'alpha' }));
    await kv.put('session:beta:state', JSON.stringify({ step: 0, owner: 'beta' }));

    const alpha = JSON.parse((await kv.get('session:alpha:state')) ?? '{}') as { step?: number; owner?: string };
    const beta = JSON.parse((await kv.get('session:beta:state')) ?? '{}') as { step?: number; owner?: string };

    assert.equal(alpha.owner, 'alpha');
    assert.equal(alpha.step, 2);
    assert.equal(beta.owner, 'beta');
    assert.equal(beta.step, 0);
  });

  it('returns null for unknown session keys (negative lookup)', async () => {
    const kv = new TemplateMemoryKv();
    const missing = await kv.get('session:non-existent:state');
    assert.equal(missing, null);
  });
});
