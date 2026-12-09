#!/usr/bin/env node
/**
 * CI guard for the lab host migration.
 *
 * - `new-lab` and `new.0trust.dev` must not appear anywhere (those hosts were deleted).
 * - `old-lab` may appear only in the allow-listed files below: the host registry, the router route and its
 *   tests, the DNS record, the legacy lab manifests, and docs.
 *
 * Usage: node scripts/check-stray-hosts.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const FORBIDDEN = /new-lab|new_lab|new\.0trust\.dev/i;
const OLD_LAB = /old-lab/i;

// Files that must spell the forbidden names to enforce the rule.
const SELF = new Set(['scripts/check-stray-hosts.mjs', '.github/workflows/reusable-lab-ci.yml']);

const OLD_LAB_ALLOWED = [
  /^scripts\/check-stray-hosts\.mjs$/,
  /^src\/contracts\/hosts\.ts$/,
  /^src\/contracts\/labManifest\.ts$/,
  /^packages\/lab-contracts\/(src|tests)\//,
  /^packages\/lab-runtime\/src\/origin\.ts$/,
  /^workers\/lab-router\/wrangler\.toml$/,
  /^workers\/lab-router\/src\/index\.test\.ts$/,
  /^tests\/routeUtils\.test\.ts$/,
  /^infra\/terraform\/main\.tf$/,
  /^docs\//,
  /^CLAUDE\.md$/
];

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !f.endsWith('package-lock.json') && !SELF.has(f));

const problems = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const allowOldLab = OLD_LAB_ALLOWED.some((re) => re.test(file));
  text.split('\n').forEach((line, i) => {
    if (FORBIDDEN.test(line)) problems.push(`${file}:${i + 1}: deleted host reference`);
    else if (OLD_LAB.test(line) && !allowOldLab) problems.push(`${file}:${i + 1}: old-lab outside the allow-list`);
  });
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} stray host reference(s).`);
  process.exit(1);
}
console.log('No stray lab host references.');
