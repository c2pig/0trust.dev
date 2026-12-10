import assert from 'node:assert/strict';
import test from 'node:test';
import { HUB_CONTENT, HUB_TRACKS } from '../src/contracts/hubContent.ts';
import { WORKBENCH_CATALOG } from '../src/contracts/workbenchCatalog.ts';

test('every catalog workbench has hub content and sits in exactly one track', () => {
  const inTracks = HUB_TRACKS.flatMap((t) => t.workbenchIds);
  for (const wb of WORKBENCH_CATALOG) {
    assert.ok(HUB_CONTENT[wb.id], `missing content for ${wb.id}`);
    assert.equal(inTracks.filter((id) => id === wb.id).length, 1, `${wb.id} must be in one track`);
  }
  assert.equal(inTracks.length, WORKBENCH_CATALOG.length);
});

test('visitor copy has no internal labels or invented wording', () => {
  const text = JSON.stringify(HUB_CONTENT);
  assert.doesNotMatch(text, /\bWB[1-9]\b/);
  assert.doesNotMatch(text, /\(You\)/);
  assert.doesNotMatch(text, /Earlier labs/i);
});

test('architecture diagrams stay generic (no hostnames, ids, keys or secrets)', () => {
  const diagrams = JSON.stringify(Object.values(HUB_CONTENT).map((c) => c.diagram));
  assert.doesNotMatch(diagrams, /https?:\/\//i);
  assert.doesNotMatch(diagrams, /\.0trust\.dev/i);
  assert.doesNotMatch(diagrams, /zerotrust-[a-z]/i);
  assert.doesNotMatch(diagrams, /secret|password|token value|arn:|projects\//i);
  for (const c of Object.values(HUB_CONTENT)) {
    assert.equal(c.diagram.columns.length, 4);
  }
});
