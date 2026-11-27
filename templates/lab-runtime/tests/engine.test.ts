/**
 * Layer 3 Template: Pure Simulation Engine Invariant Tests
 *
 * Copy into a lab repo's `tests/engine.test.ts` and test your lab's
 * pure state-transition functions without DOM or network dependencies.
 *
 * Runs with `tsx --test` or `node --test` (zero extra npm dependencies).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

interface TemplateState {
  status: 'READY' | 'BLOCKED' | 'COMPLETED';
  attempts: number;
}

function transitionTemplateState(state: TemplateState, attackMode: 'NONE' | 'POLICY_VIOLATION'): TemplateState {
  if (attackMode === 'POLICY_VIOLATION') {
    return { ...state, status: 'BLOCKED', attempts: state.attempts + 1 };
  }
  return { ...state, status: 'COMPLETED', attempts: state.attempts + 1 };
}

describe('Layer 3: Pure Simulation Engine Invariants', () => {
  it('fails closed on policy violation without mutating the input state', () => {
    const initial: TemplateState = { status: 'READY', attempts: 0 };
    const blocked = transitionTemplateState(initial, 'POLICY_VIOLATION');

    assert.equal(initial.status, 'READY');
    assert.equal(blocked.status, 'BLOCKED');
    assert.equal(blocked.attempts, 1);
  });
});
