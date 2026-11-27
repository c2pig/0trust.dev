/**
 * Layer 3 Template: Pure Selector Invariant Tests
 *
 * Copy into a lab repo's `tests/selectors.test.ts` and test your lab's
 * pure UI-derivation / badge / gate selectors.
 *
 * Runs with `tsx --test` or `node --test` (zero extra npm dependencies).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

function getPendingBadgeText(pendingCount: number): string | null {
  if (pendingCount <= 0) return null;
  return `${pendingCount} Pending`;
}

describe('Layer 3: Pure Selector Invariants', () => {
  it('derives pending badge text deterministically', () => {
    assert.equal(getPendingBadgeText(0), null);
    assert.equal(getPendingBadgeText(1), '1 Pending');
    assert.equal(getPendingBadgeText(3), '3 Pending');
  });
});
