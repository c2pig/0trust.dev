#!/usr/bin/env node
/**
 * Syncs or verifies canonical @0trust/lab-shell files across 0trust.dev and all 4 Model 1 0trust-lab-* repositories.
 *
 * Usage:
 *   node scripts/sync-lab-shell.mjs --check           # Check local sibling ../0trust-lab-* repos
 *   node scripts/sync-lab-shell.mjs --check --remote  # Check remote GitHub main branches (CI mode)
 *   node scripts/sync-lab-shell.mjs --write           # Copy canonical shell files to local sibling repos
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HUB_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(HUB_ROOT, '..');

const LAB_REPOS = [
  '0trust-lab-workforce-journey',
  '0trust-lab-agentic-transaction',
  '0trust-lab-data-byok',
  '0trust-lab-resilience-tabletop',
  '0trust-lab-secops-resilience',
  '0trust-lab-devsecops-gatekeeper',
  '0trust-lab-sase-tunnel',
  '0trust-lab-secops-soar',
  '0trust-lab-grc-compliance'
];

const SHELL_FILES = [
  'src/components/RoleSwitcherBar.tsx',
  'src/components/XRayTelemetryDrawer.tsx',
  'src/shell/index.ts',
  'src/index.css'
];

const args = new Set(process.argv.slice(2));
const writeMode = args.has('--write');
const remoteMode = args.has('--remote');
const repoArgIdx = process.argv.indexOf('--repo');
const targetRepoFilter = repoArgIdx !== -1 ? process.argv[repoArgIdx + 1]?.replace(/^c2pig\//, '') : null;

const reposToProcess = targetRepoFilter
  ? LAB_REPOS.filter((r) => r === targetRepoFilter)
  : LAB_REPOS;

if (reposToProcess.length === 0) {
  console.error(`Unknown lab repository filter: ${targetRepoFilter}`);
  process.exit(1);
}

function sha256(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 12);
}

async function fetchRemoteFile(repo, relPath) {
  const url = `https://raw.githubusercontent.com/c2pig/${repo}/main/${relPath}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

let driftCount = 0;
let updatedCount = 0;

for (const relPath of SHELL_FILES) {
  const canonicalPath = path.join(HUB_ROOT, relPath);
  if (!fs.existsSync(canonicalPath)) {
    console.error(`Missing canonical shell file: ${canonicalPath}`);
    process.exit(1);
  }
  const canonicalBytes = fs.readFileSync(canonicalPath);
  const canonicalHash = sha256(canonicalBytes);

  for (const repo of reposToProcess) {
    if (remoteMode) {
      try {
        const remoteBytes = await fetchRemoteFile(repo, relPath);
        const remoteHash = sha256(remoteBytes);
        if (!canonicalBytes.equals(remoteBytes)) {
          driftCount++;
          console.error(`DRIFT: c2pig/${repo}/${relPath} (${remoteHash}) != 0trust.dev (${canonicalHash})`);
        } else {
          console.log(`OK: c2pig/${repo}/${relPath} (${canonicalHash})`);
        }
      } catch (err) {
        driftCount++;
        console.error(`ERROR: c2pig/${repo}/${relPath} -> ${err.message}`);
      }
      continue;
    }

    const targetPath = path.join(WORKSPACE_ROOT, repo, relPath);
    if (!fs.existsSync(path.join(WORKSPACE_ROOT, repo))) {
      console.warn(`SKIP (not cloned locally): ../${repo}`);
      continue;
    }

    if (writeMode) {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath) : null;
      if (!existing || !canonicalBytes.equals(existing)) {
        fs.writeFileSync(targetPath, canonicalBytes);
        updatedCount++;
        console.log(`SYNCED: ${repo}/${relPath} (${canonicalHash})`);
      } else {
        console.log(`OK: ${repo}/${relPath} (${canonicalHash})`);
      }
    } else {
      if (!fs.existsSync(targetPath)) {
        driftCount++;
        console.error(`MISSING: ${repo}/${relPath}`);
      } else {
        const targetBytes = fs.readFileSync(targetPath);
        if (!canonicalBytes.equals(targetBytes)) {
          driftCount++;
          console.error(`DRIFT: ${repo}/${relPath} (${sha256(targetBytes)}) != 0trust.dev (${canonicalHash})`);
        } else {
          console.log(`OK: ${repo}/${relPath} (${canonicalHash})`);
        }
      }
    }
  }
}

if (writeMode) {
  console.log(`\nShell sync complete. Files updated: ${updatedCount}`);
  process.exit(0);
}

if (driftCount > 0) {
  console.error(`\nShell sync check failed with ${driftCount} drift/missing item(s). Run: node scripts/sync-lab-shell.mjs --write`);
  process.exit(1);
}

console.log('\nAll @0trust/lab-shell files are in sync.');
