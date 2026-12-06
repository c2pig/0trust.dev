import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import http from 'node:http';
import {
  HUB_ROOT,
  allocateWorkspacePorts,
  buildClonePlan,
  checkNpmrcConfig,
  executeClonePlan,
  linkSharedPackages,
  loadLabManifests,
  main,
  parseCliArgs,
  resolveSelectedManifests,
  startLocalRouterServer
} from '../scripts/dev-workspace.mjs';

describe('scripts/dev-workspace.mjs', () => {
  it('loads all 9 canonical lab manifests and allocates non-colliding web + API ports', async () => {
    const manifests = await loadLabManifests(HUB_ROOT);
    assert.equal(Object.keys(manifests).length, 9);

    const allocation = allocateWorkspacePorts(manifests, {
      routerPort: 8787,
      hubPort: 5173
    });
    assert.equal(allocation.routerPort, 8787);
    assert.equal(allocation.hubPort, 5173);
    assert.equal(allocation.labs.length, 9);

    const seenPorts = new Set([allocation.routerPort, allocation.hubPort]);
    for (const lab of allocation.labs) {
      assert.equal(lab.apiPort, lab.webPort + 1000);
      assert.equal(seenPorts.has(lab.webPort), false, `Duplicate webPort ${lab.webPort}`);
      assert.equal(seenPorts.has(lab.apiPort), false, `Duplicate apiPort ${lab.apiPort}`);
      seenPorts.add(lab.webPort);
      seenPorts.add(lab.apiPort);
    }
  });

  it('rejects port collisions and unknown --repos filters', async () => {
    const manifests = await loadLabManifests(HUB_ROOT);
    assert.throws(
      () => allocateWorkspacePorts(manifests, { routerPort: 5176, hubPort: 5173 }),
      /Port collision on 5176/
    );
    assert.throws(
      () => resolveSelectedManifests(manifests, ['nonexistent-lab']),
      /No lab manifests matched/
    );
  });

  it('checks ~/.npmrc and repo .npmrc without leaking tokens', () => {
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'npmrc-home-'));
    try {
      const missing = checkNpmrcConfig({ homeDir: tmpHome, repoDirs: [], env: {} });
      assert.equal(missing.ok, false);
      assert.ok(missing.instructions.includes('@c2pig:registry=https://npm.pkg.github.com'));

      const secretValue = 'ghp_SUPER_SECRET_SHOULD_NEVER_APPEAR';
      fs.writeFileSync(
        path.join(tmpHome, '.npmrc'),
        `@c2pig:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=${secretValue}\n`,
        'utf8'
      );
      const valid = checkNpmrcConfig({ homeDir: tmpHome, repoDirs: [], env: {} });
      assert.equal(valid.ok, true);
      assert.equal(JSON.stringify(valid).includes(secretValue), false);

      const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'npmrc-repo-'));
      try {
        fs.writeFileSync(
          path.join(tmpRepo, '.npmrc'),
          '@c2pig:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}\n',
          'utf8'
        );
        const missingEnv = checkNpmrcConfig({
          homeDir: path.join(tmpHome, 'missing'),
          repoDirs: [tmpRepo],
          env: {}
        });
        assert.equal(missingEnv.ok, false);

        const withEnv = checkNpmrcConfig({
          homeDir: path.join(tmpHome, 'missing'),
          repoDirs: [tmpRepo],
          env: { NODE_AUTH_TOKEN: secretValue }
        });
        assert.equal(withEnv.ok, true);
        assert.equal(JSON.stringify(withEnv).includes(secretValue), false);
      } finally {
        fs.rmSync(tmpRepo, { recursive: true, force: true });
      }
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true });
    }
  });

  it('parses CLI flags, builds clone plan, and executes --dry-run and --help cleanly', async () => {
    const parsed = parseCliArgs([
      '--dir',
      '/tmp/ws',
      '--repos',
      'data-byok,0trust-lab-secops-soar',
      '--skip-clone',
      '--link-packages',
      '--dry-run'
    ]);
    assert.equal(parsed.dir, path.resolve('/tmp/ws'));
    assert.deepEqual(parsed.repos, ['data-byok', '0trust-lab-secops-soar']);
    assert.equal(parsed.skipClone, true);
    assert.equal(parsed.linkPackages, true);
    assert.equal(parsed.dryRun, true);

    const manifests = await loadLabManifests(HUB_ROOT);
    const plan = buildClonePlan({
      manifests,
      targetDir: '/tmp/ws',
      repoFilter: ['data-byok', 'secops-soar']
    });
    assert.equal(plan.length, 2);
    assert.equal(plan[0].fullRepo, 'c2pig/0trust-lab-data-byok');
    assert.equal(plan[1].fullRepo, 'c2pig/0trust-lab-secops-soar');

    const dryRes = await main([
      '--dir',
      '/tmp/ws',
      '--repos',
      'data-byok,secops-soar',
      '--dry-run'
    ]);
    assert.equal(dryRes.exitCode, 0);
    assert.equal(dryRes.allocation.labs.length, 2);

    const cliHelp = spawnSync(
      process.execPath,
      [path.join(HUB_ROOT, 'scripts/dev-workspace.mjs'), '--help'],
      { encoding: 'utf8' }
    );
    assert.equal(cliHelp.status, 0);
    assert.ok(cliHelp.stdout.includes('--link-packages'));
    assert.ok(cliHelp.stdout.includes('--dry-run'));
  });

  it('links @c2pig/* packages into target lab directories and skips inaccessible repos gracefully', async () => {
    const tmpWs = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-ws-link-'));
    try {
      const fakeLab = path.join(tmpWs, '0trust-lab-data-byok');
      fs.mkdirSync(fakeLab, { recursive: true });

      const linked = linkSharedPackages({
        hubRoot: HUB_ROOT,
        targetDirs: [fakeLab],
        dryRun: false
      });
      assert.equal(linked.length, 1);
      assert.equal(linked[0].mode, 'symlink');
      assert.equal(
        fs.lstatSync(path.join(fakeLab, 'node_modules/@c2pig/lab-contracts')).isSymbolicLink(),
        true
      );
      assert.equal(
        fs.lstatSync(path.join(fakeLab, 'node_modules/@c2pig/lab-shell')).isSymbolicLink(),
        true
      );
      assert.equal(
        fs.lstatSync(path.join(fakeLab, 'node_modules/@c2pig/lab-runtime')).isSymbolicLink(),
        true
      );

      const manifests = await loadLabManifests(HUB_ROOT);
      const plan = buildClonePlan({
        manifests,
        targetDir: tmpWs,
        repoFilter: ['data-byok', 'secops-soar']
      });
      const dryClone = await executeClonePlan(plan, { dryRun: true });
      assert.equal(dryClone.find((r) => r.labId === 'data-byok')?.action, 'exists');
      assert.equal(dryClone.find((r) => r.labId === 'secops-soar')?.action, 'would-clone');

      const skipped = await executeClonePlan(
        [
          {
            fullRepo: 'c2pig/nonexistent-private-repo',
            name: 'nonexistent-private-repo',
            kind: 'upstream',
            labId: null,
            targetPath: path.join(tmpWs, 'nonexistent-private-repo'),
            exists: false
          }
        ],
        {
          dryRun: false,
          ghToken: '',
          fetchImpl: async () => new Response(null, { status: 404 })
        }
      );
      assert.equal(skipped[0].action, 'skipped-inaccessible');
    } finally {
      fs.rmSync(tmpWs, { recursive: true, force: true });
    }
  });

  it('routes local /api/auth/me, /api/lease/*/status, /api/<slug>/*, and 404 via startLocalRouterServer', async () => {
    const mockApi = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, path: req.url, forwardedHost: req.headers['x-forwarded-host'] }));
    });
    await new Promise((resolve) => mockApi.listen(0, '127.0.0.1', resolve));
    const apiPort = mockApi.address().port;

    const router = await startLocalRouterServer({
      routerPort: 0,
      hubPort: null,
      labs: [
        {
          id: 'data-byok',
          routePath: '/data-byok',
          apiPrefix: '/api/data-byok',
          webPort: 15176,
          apiPort
        }
      ]
    });
    const routerPort = router.address().port;

    try {
      const authRes = await fetch(`http://127.0.0.1:${routerPort}/api/auth/me`);
      assert.equal(authRes.status, 200);
      assert.deepEqual(await authRes.json(), { authenticated: false, name: null, email: null });

      const leaseRes = await fetch(`http://127.0.0.1:${routerPort}/api/lease/data-byok/status`);
      assert.equal(leaseRes.status, 200);
      assert.equal((await leaseRes.json()).enabled, false);

      const apiRes = await fetch(`http://127.0.0.1:${routerPort}/api/data-byok/tokenize`);
      assert.equal(apiRes.status, 200);
      const apiBody = await apiRes.json();
      assert.equal(apiBody.path, '/api/data-byok/tokenize');

      const slugApiRes = await fetch(`http://127.0.0.1:${routerPort}/data-byok/api/data-byok/tokenize`);
      assert.equal(slugApiRes.status, 200);
      assert.equal((await slugApiRes.json()).path, '/api/data-byok/tokenize');

      const notFoundRes = await fetch(`http://127.0.0.1:${routerPort}/unknown`);
      assert.equal(notFoundRes.status, 404);
    } finally {
      router.close();
      mockApi.close();
    }
  });
});
