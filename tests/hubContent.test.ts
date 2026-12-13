import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

test('architecture diagrams stay generic (no hostnames, ids, keys or secret values)', () => {
  const diagrams = JSON.stringify(Object.values(HUB_CONTENT).map((c) => c.diagram));
  assert.doesNotMatch(diagrams, /https?:\/\//i);
  assert.doesNotMatch(diagrams, /\.0trust\.dev/i);
  assert.doesNotMatch(diagrams, /zerotrust-[a-z]/i);
  assert.doesNotMatch(diagrams, /password|token value|arn:|projects\//i);

  for (const wb of WORKBENCH_CATALOG) {
    const svgPath = resolve('src/assets/diagrams', `${wb.id}.svg`);
    const svg = readFileSync(svgPath, 'utf8');
    const svgContent = svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');
    assert.match(svg, /viewBox="0 0 1280 620"/, `${wb.id}.svg viewBox`);
    assert.doesNotMatch(svgContent, /https?:\/\//i, `${wb.id}.svg URL`);
    assert.doesNotMatch(svgContent, /\.0trust\.dev/i, `${wb.id}.svg domain`);
    assert.doesNotMatch(svgContent, /zerotrust-[a-z]/i, `${wb.id}.svg service id`);
    assert.doesNotMatch(svgContent, /password|token value|arn:|projects\//i, `${wb.id}.svg secret/project id`);
  }
});

test('every department explains each flow step and role', () => {
  for (const [id, c] of Object.entries(HUB_CONTENT)) {
    assert.equal(c.flowExplain.length, c.flow.length, `${id} flowExplain`);
    assert.equal(c.roleExplain.length, c.roles.length, `${id} roleExplain`);
    assert.ok(c.rolesIntro.length > 0);
  }
  const text = JSON.stringify(Object.values(HUB_CONTENT).map((c) => [c.flowExplain, c.roleExplain, c.rolesIntro]));
  assert.doesNotMatch(text, /workbench|\bWB\d\b|https?:\/\//i);
});

test('every flow step names the role that acts in it', () => {
  for (const [id, c] of Object.entries(HUB_CONTENT)) {
    assert.equal(c.flowRole.length, c.flow.length, `${id} flowRole`);
    for (const r of c.flowRole) assert.ok(Number.isInteger(r) && r >= 0 && r < c.roles.length, `${id} role index`);
  }
});
