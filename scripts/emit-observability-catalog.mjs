#!/usr/bin/env node
/**
 * Emits src/contracts/observability.json from WORKBENCH_CATALOG so external
 * tooling (such as managed-infrastructure/grafana/) can read workbench
 * observability metadata without TypeScript compilation.
 *
 * Usage:
 *   node scripts/emit-observability-catalog.mjs
 *   node scripts/emit-observability-catalog.mjs --check
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKBENCH_CATALOG } from '../src/contracts/workbenchCatalog.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../src/contracts/observability.json');
const checkMode = process.argv.includes('--check');

const payload = WORKBENCH_CATALOG.map((wb) => ({
  id: wb.id,
  number: wb.number,
  ...(wb.observability ?? {}),
}));

const serialized = JSON.stringify(payload, null, 2) + '\n';

if (checkMode) {
  const existing = fs.existsSync(OUT_PATH) ? fs.readFileSync(OUT_PATH, 'utf8') : '';
  if (existing !== serialized) {
    console.error(`Drift detected in ${OUT_PATH}. Run: node scripts/emit-observability-catalog.mjs`);
    process.exit(1);
  }
  console.log('observability.json is up to date.');
} else {
  fs.writeFileSync(OUT_PATH, serialized);
  console.log(`Wrote ${OUT_PATH} (${payload.length} workbenches).`);
}
