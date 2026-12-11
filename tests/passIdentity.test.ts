import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { firstNameFrom, initialFrom, isPassExpired, timeLeftLabel } from '../src/contracts/passIdentity.ts';

describe('firstNameFrom', () => {
  it('uses the first word of a full name', () => {
    assert.equal(firstNameFrom('Alice Tan'), 'Alice');
    assert.equal(firstNameFrom('JORDAN lee'), 'Jordan');
  });
  it('derives a name from an email local part and never returns the email', () => {
    assert.equal(firstNameFrom('alice.tan+lab@example.com'), 'Alice');
    assert.equal(firstNameFrom('kokboon@gmail.com'), 'Kokboon');
  });
  it('returns null when nothing usable is there', () => {
    assert.equal(firstNameFrom('Visitor'), null);
    assert.equal(firstNameFrom('x1234@example.com'), null);
    assert.equal(firstNameFrom('12345'), null);
    assert.equal(firstNameFrom('info@example.com'), null);
    assert.equal(firstNameFrom(null), null);
    assert.equal(firstNameFrom(''), null);
  });
});

describe('initialFrom', () => {
  it('falls back to G', () => {
    assert.equal(initialFrom('alice@example.com'), 'A');
    assert.equal(initialFrom('Visitor'), 'G');
  });
});

describe('timeLeftLabel', () => {
  const now = Date.parse('2026-12-11T00:00:00Z');
  it('formats hours and minutes', () => {
    assert.equal(timeLeftLabel('2026-12-11T11:42:30Z', now), '11h 42m left');
    assert.equal(timeLeftLabel('2026-12-11T00:42:00Z', now), '42m left');
    assert.equal(timeLeftLabel('2026-12-11T00:00:30Z', now), 'Under 1m left');
  });
  it('returns null when expired, missing or invalid', () => {
    assert.equal(timeLeftLabel('2026-12-10T23:00:00Z', now), null);
    assert.equal(timeLeftLabel(null, now), null);
    assert.equal(timeLeftLabel('nope', now), null);
    assert.equal(isPassExpired('2026-12-10T23:00:00Z', now), true);
    assert.equal(isPassExpired(null, now), false);
  });
});
