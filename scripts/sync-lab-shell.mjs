#!/usr/bin/env node
/**
 * Syncs or verifies canonical @0trust/lab-shell, observability middleware, and Cloud Run
 * runtime template files across 0trust.dev and all 9 0trust-lab-* repositories.
 *
 * Usage:
 *   node scripts/sync-lab-shell.mjs --check                        # Check local sibling ../0trust-lab-* repos
 *   node scripts/sync-lab-shell.mjs --check --remote               # Check remote GitHub main branches (CI mode)
 *   node scripts/sync-lab-shell.mjs --write                        # Copy canonical files to local sibling repos
 *   node scripts/sync-lab-shell.mjs --write --repo <repo-name>     # Sync a single lab repository
 *   node scripts/sync-lab-shell.mjs --write --labs-dir <dir>       # Override parent directory for sibling repos
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HUB_ROOT = path.resolve(__dirname, '..');
const DEFAULT_WORKSPACE_ROOT = path.resolve(HUB_ROOT, '..');

async function loadLabReposFromManifest() {
  const tsPath = path.join(HUB_ROOT, 'src/contracts/labManifest.ts');
  const source = fs.readFileSync(tsPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText;

  const tmpDir = path.join(HUB_ROOT, `.tmp-sync-shell-${process.pid}`);
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpFile = path.join(tmpDir, 'labManifest.mjs');
  fs.writeFileSync(tmpFile, transpiled, 'utf8');
  try {
    const mod = await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
    return Object.values(mod.LIVE_LAB_MANIFESTS).map((m) =>
      String(m.repo).replace(/^c2pig\//, '')
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const DIRECT_SYNC_FILES = [
  'src/components/LabLeaseGuard.tsx',
  'src/components/RoleSwitcherBar.tsx',
  'src/components/XRayTelemetryDrawer.tsx',
  'src/components/ds/ApprovalDecisionCard.tsx',
  'src/components/ds/CodeProofBlock.tsx',
  'src/components/ds/InspectionDrawer.tsx',
  'src/components/ds/StatusBadge.tsx',
  'src/components/ds/SurfaceCard.tsx',
  'src/components/ds/index.ts',
  'src/shell/index.ts',
  'src/styles/tokens.css',
  'src/styles/shell.css',
  // Hub-only styles moved to src/styles/workbench.css in Wave 3; lab repos drop campus.css in Wave 5
  'functions/api/_middleware.ts',
  'functions/api/_telemetry.ts'
].map((relPath) => ({ source: relPath, target: relPath }));

const TEMPLATE_SYNC_FILES = [
  { source: 'templates/lab-runtime/kvAdapter.ts', target: 'server/kvAdapter.ts' },
  { source: 'templates/lab-runtime/origin.ts', target: 'server/origin.ts' },
  { source: 'templates/lab-runtime/runtime.ts', target: 'server/runtime.ts' },
  { source: 'templates/lab-runtime/index.ts', target: 'server/index.ts' },
  {
    source: 'templates/lab-runtime/Dockerfile',
    target: 'Dockerfile',
    // Gatekeeper bundles compiled OPA/Rego WASM policies from ./policies
    excludeRepos: ['0trust-lab-devsecops-gatekeeper']
  }
];

const ALL_SYNC_ENTRIES = [...DIRECT_SYNC_FILES, ...TEMPLATE_SYNC_FILES];

const LAB_REPOS = await loadLabReposFromManifest();

const args = new Set(process.argv.slice(2));
const writeMode = args.has('--write');
const remoteMode = args.has('--remote');
const repoArgIdx = process.argv.indexOf('--repo');
const targetRepoFilter =
  repoArgIdx !== -1 ? process.argv[repoArgIdx + 1]?.replace(/^c2pig\//, '') : null;
const labsDirIdx = process.argv.indexOf('--labs-dir');
const targetRootIdx = process.argv.indexOf('--target-root');
const explicitDirIdx = labsDirIdx !== -1 ? labsDirIdx : targetRootIdx;
const explicitTargetRoot =
  explicitDirIdx !== -1 && process.argv[explicitDirIdx + 1]
    ? path.resolve(process.argv[explicitDirIdx + 1])
    : null;
const ghReadToken = process.env.GH_READ_TOKEN?.trim() || '';

const reposToProcess = targetRepoFilter
  ? LAB_REPOS.filter((r) => r === targetRepoFilter)
  : LAB_REPOS;

if (reposToProcess.length === 0) {
  console.error(`Unknown lab repository filter: ${targetRepoFilter}`);
  process.exit(1);
}

function resolveLocalRepoDir(repo) {
  if (explicitTargetRoot) {
    return path.join(explicitTargetRoot, repo);
  }
  const candidates = [
    path.join(DEFAULT_WORKSPACE_ROOT, repo),
    path.join(process.cwd(), repo),
    path.resolve(process.cwd(), '..', repo)
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0];
}

function sha256(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 12);
}

const repoAccessibleCache = new Map();

async function isRepoAccessible(repo) {
  if (repoAccessibleCache.has(repo)) {
    return repoAccessibleCache.get(repo);
  }
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': '0trust-dev-sync-lab-shell'
  };
  if (ghReadToken) {
    headers.Authorization = `Bearer ${ghReadToken}`;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/c2pig/${repo}`, { headers });
    const accessible = res.ok;
    repoAccessibleCache.set(repo, accessible);
    return accessible;
  } catch {
    repoAccessibleCache.set(repo, false);
    return false;
  }
}

async function fetchRemoteFile(repo, relPath) {
  if (ghReadToken) {
    const apiUrl = `https://api.github.com/repos/c2pig/${repo}/contents/${relPath}?ref=main`;
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github.raw+json',
        Authorization: `Bearer ${ghReadToken}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': '0trust-dev-sync-lab-shell'
      }
    });
    if (res.ok) {
      return { bytes: Buffer.from(await res.arrayBuffer()), skippedPrivate: false };
    }
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      const accessible = await isRepoAccessible(repo);
      if (!accessible) {
        return { bytes: null, skippedPrivate: true };
      }
    }
    throw new Error(`HTTP ${res.status} fetching ${apiUrl}`);
  }

  const url = `https://raw.githubusercontent.com/c2pig/${repo}/main/${relPath}`;
  const res = await fetch(url);
  if (res.ok) {
    return { bytes: Buffer.from(await res.arrayBuffer()), skippedPrivate: false };
  }
  if (res.status === 401 || res.status === 403 || res.status === 404) {
    const accessible = await isRepoAccessible(repo);
    if (!accessible) {
      return { bytes: null, skippedPrivate: true };
    }
  }
  throw new Error(`HTTP ${res.status} fetching ${url}`);
}

let driftCount = 0;
let updatedCount = 0;
const skippedPrivateRepos = new Set();
const migratedRepoCache = new Map();

async function isRepoMigratedToLabShell(repo) {
  if (migratedRepoCache.has(repo)) {
    return migratedRepoCache.get(repo);
  }
  let pkgJsonBytes = null;
  if (remoteMode) {
    if (skippedPrivateRepos.has(repo)) {
      migratedRepoCache.set(repo, false);
      return false;
    }
    try {
      const { bytes, skippedPrivate } = await fetchRemoteFile(repo, 'package.json');
      if (skippedPrivate) {
        skippedPrivateRepos.add(repo);
        console.warn(
          `SKIP (private/unreachable without GH_READ_TOKEN): c2pig/${repo}`
        );
        migratedRepoCache.set(repo, false);
        return false;
      }
      pkgJsonBytes = bytes;
    } catch {
      migratedRepoCache.set(repo, false);
      return false;
    }
  } else {
    const repoDir = resolveLocalRepoDir(repo);
    const pkgPath = path.join(repoDir, 'package.json');
    if (!fs.existsSync(pkgPath)) {
      migratedRepoCache.set(repo, false);
      return false;
    }
    pkgJsonBytes = fs.readFileSync(pkgPath);
  }

  try {
    const pkg = JSON.parse(pkgJsonBytes.toString('utf8'));
    const migrated = Boolean(
      pkg?.dependencies?.['@c2pig/lab-shell'] || pkg?.devDependencies?.['@c2pig/lab-shell']
    );
    if (migrated) {
      console.log(`SKIP (migrated to @c2pig/lab-shell): c2pig/${repo}`);
    }
    migratedRepoCache.set(repo, migrated);
    return migrated;
  } catch {
    migratedRepoCache.set(repo, false);
    return false;
  }
}

for (const { source, target, excludeRepos } of ALL_SYNC_ENTRIES) {
  const canonicalPath = path.join(HUB_ROOT, source);
  if (!fs.existsSync(canonicalPath)) {
    console.error(`Missing canonical file: ${canonicalPath}`);
    process.exit(1);
  }
  const canonicalBytes = fs.readFileSync(canonicalPath);
  const canonicalHash = sha256(canonicalBytes);

  for (const repo of reposToProcess) {
    if (excludeRepos?.includes(repo)) {
      console.log(`SKIP (lab-specific override): ${repo}/${target}`);
      continue;
    }

    if (await isRepoMigratedToLabShell(repo)) {
      continue;
    }

    if (remoteMode) {
      if (skippedPrivateRepos.has(repo)) {
        continue;
      }
      try {
        const { bytes: remoteBytes, skippedPrivate } = await fetchRemoteFile(repo, target);
        if (skippedPrivate) {
          skippedPrivateRepos.add(repo);
          console.warn(
            `SKIP (private/unreachable without GH_READ_TOKEN): c2pig/${repo}`
          );
          continue;
        }
        const remoteHash = sha256(remoteBytes);
        if (!canonicalBytes.equals(remoteBytes)) {
          driftCount++;
          console.error(
            `DRIFT: c2pig/${repo}/${target} (${remoteHash}) != 0trust.dev/${source} (${canonicalHash})`
          );
        } else {
          console.log(`OK: c2pig/${repo}/${target} (${canonicalHash})`);
        }
      } catch (err) {
        driftCount++;
        console.error(`ERROR: c2pig/${repo}/${target} -> ${err.message}`);
      }
      continue;
    }

    const repoDir = resolveLocalRepoDir(repo);
    if (!fs.existsSync(repoDir)) {
      console.warn(`SKIP (not cloned locally): ${repoDir}`);
      continue;
    }

    const targetPath = path.join(repoDir, target);

    if (writeMode) {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath) : null;
      if (!existing || !canonicalBytes.equals(existing)) {
        fs.writeFileSync(targetPath, canonicalBytes);
        updatedCount++;
        console.log(`SYNCED: ${repo}/${target} <- ${source} (${canonicalHash})`);
      } else {
        console.log(`OK: ${repo}/${target} (${canonicalHash})`);
      }
    } else {
      if (!fs.existsSync(targetPath)) {
        driftCount++;
        console.error(`MISSING: ${repo}/${target}`);
      } else {
        const targetBytes = fs.readFileSync(targetPath);
        if (!canonicalBytes.equals(targetBytes)) {
          driftCount++;
          console.error(
            `DRIFT: ${repo}/${target} (${sha256(targetBytes)}) != 0trust.dev/${source} (${canonicalHash})`
          );
        } else {
          console.log(`OK: ${repo}/${target} (${canonicalHash})`);
        }
      }
    }
  }
}

if (writeMode) {
  console.log(`\nShell & runtime sync complete. Files updated: ${updatedCount}`);
  process.exit(0);
}

if (driftCount > 0) {
  console.error(
    `\nShell & runtime sync check failed with ${driftCount} drift/missing item(s). Run: node scripts/sync-lab-shell.mjs --write`
  );
  process.exit(1);
}

console.log('\nAll @0trust/lab-shell and runtime files are in sync.');
