#!/usr/bin/env node
/**
 * Validates that lab.manifest.json in each c2pig/0trust-lab-* repository matches
 * LIVE_LAB_MANIFESTS in src/contracts/labManifest.ts.
 *
 * Usage:
 *   node scripts/validate-lab-manifests.mjs            # Fetch from GitHub main
 *   node scripts/validate-lab-manifests.mjs --local    # Read from sibling ../0trust-lab-* dirs
 *   node scripts/validate-lab-manifests.mjs --local --labs-dir <dir>
 *   node scripts/validate-lab-manifests.mjs --repo c2pig/0trust-lab-workforce-journey
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HUB_ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const labsDirIdx = args.indexOf('--labs-dir');
const WORKSPACE_ROOT =
  labsDirIdx !== -1 && args[labsDirIdx + 1]
    ? path.resolve(args[labsDirIdx + 1])
    : path.resolve(HUB_ROOT, '..');

const localMode = args.includes('--local');
const repoArgIdx = args.indexOf('--repo');
const repoFilter = repoArgIdx !== -1 ? args[repoArgIdx + 1] : null;
const manifestB64Idx = args.indexOf('--manifest-b64');
const manifestB64 =
  (manifestB64Idx !== -1 && args[manifestB64Idx + 1]) ||
  process.env.DISPATCH_MANIFEST_B64?.trim() ||
  '';
const ghReadToken = process.env.GH_READ_TOKEN?.trim() || '';

async function loadHubManifests() {
  const tsPath = path.join(HUB_ROOT, 'src/contracts/labManifest.ts');
  const source = fs.readFileSync(tsPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText;

  const tmpDir = path.join(HUB_ROOT, '.tmp-validate');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpFile = path.join(tmpDir, 'labManifest.mjs');
  fs.writeFileSync(tmpFile, transpiled, 'utf8');
  try {
    const mod = await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
    return mod.LIVE_LAB_MANIFESTS;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function isRepoAccessible(repoSlug) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': '0trust-dev-validate-lab-manifests'
  };
  if (ghReadToken) {
    headers.Authorization = `Bearer ${ghReadToken}`;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${repoSlug}`, { headers });
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchLabManifest(repoSlug, usePayloadB64) {
  if (usePayloadB64 && manifestB64) {
    const decoded = Buffer.from(manifestB64, 'base64').toString('utf8');
    return { manifest: JSON.parse(decoded), skippedPrivate: false };
  }

  const repoDir = repoSlug.replace(/^c2pig\//, '');
  if (localMode) {
    const manifestPath = path.join(WORKSPACE_ROOT, repoDir, 'lab.manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`Missing local manifest at ${manifestPath}`);
    }
    return { manifest: JSON.parse(fs.readFileSync(manifestPath, 'utf8')), skippedPrivate: false };
  }

  if (ghReadToken) {
    const apiUrl = `https://api.github.com/repos/${repoSlug}/contents/lab.manifest.json?ref=main`;
    const res = await fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github.raw+json',
        Authorization: `Bearer ${ghReadToken}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': '0trust-dev-validate-lab-manifests'
      }
    });
    if (res.ok) {
      return { manifest: await res.json(), skippedPrivate: false };
    }
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      const accessible = await isRepoAccessible(repoSlug);
      if (!accessible) {
        return { manifest: null, skippedPrivate: true };
      }
    }
    throw new Error(`HTTP ${res.status} fetching ${apiUrl}`);
  }

  const url = `https://raw.githubusercontent.com/${repoSlug}/main/lab.manifest.json`;
  const res = await fetch(url);
  if (res.ok) {
    return { manifest: await res.json(), skippedPrivate: false };
  }
  if (res.status === 401 || res.status === 403 || res.status === 404) {
    const accessible = await isRepoAccessible(repoSlug);
    if (!accessible) {
      return { manifest: null, skippedPrivate: true };
    }
  }
  throw new Error(`HTTP ${res.status} fetching ${url}`);
}

function normalize(val) {
  return JSON.stringify(val);
}

const COMPARED_FIELDS = [
  'id',
  'title',
  'domainLabel',
  'description',
  'repo',
  'routePath',
  'apiPrefix',
  'standaloneUrl',
  'localDevPort',
  'archetype',
  'seats',
  'apiEndpoints',
  'kvPrefixes',
  'infraDependencies',
  'diagrams'
];

const hubManifests = await loadHubManifests();
const entries = Object.values(hubManifests).filter((m) =>
  repoFilter ? m.repo === repoFilter || m.repo.endsWith(`/${repoFilter}`) : true
);

if (entries.length === 0) {
  console.error(`No matching lab manifest found for --repo ${repoFilter}`);
  process.exit(1);
}

if (manifestB64 && entries.length !== 1) {
  console.error('DISPATCH_MANIFEST_B64 / --manifest-b64 requires --repo targeting a single lab.');
  process.exit(1);
}

let failures = 0;
let validatedCount = 0;
let skippedCount = 0;

for (const expected of entries) {
  try {
    const { manifest: actual, skippedPrivate } = await fetchLabManifest(
      expected.repo,
      Boolean(manifestB64)
    );
    if (skippedPrivate) {
      skippedCount++;
      console.warn(`SKIP (private/unreachable without GH_READ_TOKEN): ${expected.repo}`);
      continue;
    }

    validatedCount++;
    const diffs = [];

    for (const field of COMPARED_FIELDS) {
      if (normalize(actual[field]) !== normalize(expected[field])) {
        diffs.push(
          `  - ${field}:\n      hub: ${normalize(expected[field])}\n      lab: ${normalize(actual[field])}`
        );
      }
    }

    const expectedVisibility = expected.visibility ?? 'public';
    const actualVisibility = actual.visibility ?? 'public';
    if (actualVisibility !== expectedVisibility) {
      diffs.push(
        `  - visibility:\n      hub: ${normalize(expectedVisibility)}\n      lab: ${normalize(actualVisibility)}`
      );
    }

    if (diffs.length > 0) {
      failures++;
      console.error(`MISMATCH: ${expected.repo} (${expected.id})\n${diffs.join('\n')}`);
    } else {
      console.log(`ALIGNED: ${expected.repo} (${expected.id}) -> ${expected.standaloneUrl}`);
    }
  } catch (err) {
    failures++;
    console.error(`ERROR: ${expected.repo} -> ${err.message}`);
  }
}

if (failures > 0) {
  console.error(`\nManifest validation failed for ${failures} lab(s).`);
  process.exit(1);
}

console.log(
  `\nValidated ${validatedCount} lab manifest(s) (${skippedCount} private/unreachable skipped) against src/contracts/labManifest.ts.`
);
