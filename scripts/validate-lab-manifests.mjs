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

async function fetchLabManifest(repoSlug) {
  const repoDir = repoSlug.replace(/^c2pig\//, '');
  if (localMode) {
    const manifestPath = path.join(WORKSPACE_ROOT, repoDir, 'lab.manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`Missing local manifest at ${manifestPath}`);
    }
    return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  }

  const url = `https://raw.githubusercontent.com/${repoSlug}/main/lab.manifest.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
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

let failures = 0;

for (const expected of entries) {
  try {
    const actual = await fetchLabManifest(expected.repo);
    const diffs = [];

    for (const field of COMPARED_FIELDS) {
      if (normalize(actual[field]) !== normalize(expected[field])) {
        diffs.push(
          `  - ${field}:\n      hub: ${normalize(expected[field])}\n      lab: ${normalize(actual[field])}`
        );
      }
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

console.log(`\nAll ${entries.length} lab manifest(s) aligned with src/contracts/labManifest.ts.`);
