#!/usr/bin/env node
// Re-pins every `uses: c2pig/0trust.dev/.github/workflows/<file>@<ref>` line in the given lab repo
// checkouts to one hub commit, so all labs run the same shared CI, deploy and diagram-check.
//
//   node scripts/bump-lab-workflow-pins.mjs <hub-commit-sha> <lab-repo-dir>...
//   node scripts/bump-lab-workflow-pins.mjs $(git rev-parse origin/main) ../0trust-*
//
// It only edits files; commit and open a PR per repo as usual. It exits 1 if a caller
// references a hub workflow that does not exist at that commit.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [sha, ...repoDirs] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(sha ?? '') || repoDirs.length === 0) {
  console.error('usage: bump-lab-workflow-pins.mjs <40-char hub commit sha> <lab-repo-dir>...');
  process.exit(2);
}

const hubRoot = fileURLToPath(new URL('..', import.meta.url));
const hubWorkflowExists = (file) => {
  try {
    execFileSync('git', ['-C', hubRoot, 'cat-file', '-e', `${sha}:.github/workflows/${file}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const pattern = /uses: c2pig\/0trust\.dev\/\.github\/workflows\/([\w.-]+\.ya?ml)@[0-9a-zA-Z._/-]+(?: # \S+)?/g;
let missing = 0;
let changed = 0;

for (const dir of repoDirs) {
  const wfDir = join(dir, '.github', 'workflows');
  if (!existsSync(wfDir)) continue;
  for (const name of readdirSync(wfDir).filter((f) => /\.ya?ml$/.test(f))) {
    const path = join(wfDir, name);
    const before = readFileSync(path, 'utf8');
    const after = before.replace(pattern, (_match, file) => {
      if (!hubWorkflowExists(file)) {
        console.error(`MISSING ${path}: hub has no .github/workflows/${file} at ${sha}`);
        missing += 1;
      }
      return `uses: c2pig/0trust.dev/.github/workflows/${file}@${sha} # main`;
    });
    if (after !== before) {
      writeFileSync(path, after);
      changed += 1;
      console.log(`pinned ${path}`);
    }
  }
}

console.log(`${changed} workflow file(s) re-pinned to ${sha.slice(0, 7)}`);
process.exit(missing ? 1 : 0);
