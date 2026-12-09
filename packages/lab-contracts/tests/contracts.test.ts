import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import {
  LIVE_LAB_MANIFESTS as HUB_MANIFESTS,
  isLabPublic as hubIsLabPublic,
  resolveLabTargetUrl as hubResolveLabTargetUrl
} from '../../../src/contracts/labManifest.ts';
import {
  LIVE_LAB_MANIFESTS,
  PILLAR_REPOSITORIES,
  MCP_POLICY_CONTRACTS,
  getLabManifest,
  getPublicLabManifests,
  isLabPublic,
  resolveLabTargetUrl
} from '../dist/index.js';

describe('@c2pig/lab-contracts', () => {
  const origWindow = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    if (origWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = origWindow;
    }
  });

  it('stays in exact parity with hub src/contracts/labManifest.ts', () => {
    assert.deepEqual(LIVE_LAB_MANIFESTS, HUB_MANIFESTS);
    assert.equal(Object.keys(LIVE_LAB_MANIFESTS).length, 9);
  });

  it('provides visibility filtering and lookup helpers', () => {
    assert.equal(isLabPublic({}), true);
    assert.equal(isLabPublic({ visibility: 'public' }), true);
    assert.equal(isLabPublic({ visibility: 'private' }), false);
    assert.equal(hubIsLabPublic({ visibility: 'private' }), false);

    const soar = getLabManifest('secops-soar');
    assert.equal(soar.localDevPort, 5181);
    assert.equal(soar.routePath, '/secops-soar');
    assert.equal(getPublicLabManifests().length, 9);
  });

  it('resolves standaloneUrl outside browser and localhost dev URL in browser', () => {
    const manifest = getLabManifest('secops-soar');
    assert.equal(resolveLabTargetUrl(manifest), 'https://old-lab.0trust.dev/secops-soar');
    assert.equal(hubResolveLabTargetUrl(manifest), 'https://old-lab.0trust.dev/secops-soar');

    (globalThis as { window?: unknown }).window = {
      location: { hostname: 'localhost' }
    };
    assert.equal(resolveLabTargetUrl(manifest), 'http://localhost:5181/secops-soar');
  });

  it('exports ecosystem contracts and MCP policy definitions', () => {
    assert.ok(Array.isArray(PILLAR_REPOSITORIES));
    assert.ok(PILLAR_REPOSITORIES.length >= 5);
    assert.ok(MCP_POLICY_CONTRACTS.toolAllowlist.roles['erp-operator']);
  });
});
