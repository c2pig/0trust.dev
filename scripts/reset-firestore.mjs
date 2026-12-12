#!/usr/bin/env node
// Writes the two canonical reset documents to Firestore after the edge reset webhook succeeded.
// Keyless: the weekly-reset workflow impersonates sa-reset-0trust-dev through WIF and passes the short-lived
// access token in GCP_ACCESS_TOKEN. Same document ids and shape as functions/api/admin/reset.ts used to write.
//
//   GCP_ACCESS_TOKEN=... GCP_PROJECT_ID=... node scripts/reset-firestore.mjs /tmp/reset_response.json
import { readFileSync } from 'node:fs';

const [file] = process.argv.slice(2);
const { GCP_ACCESS_TOKEN, GCP_PROJECT_ID, FIRESTORE_COLLECTION = 'kv_state' } = process.env;
if (!file || !GCP_ACCESS_TOKEN || !GCP_PROJECT_ID) {
  console.error('usage: GCP_ACCESS_TOKEN=... GCP_PROJECT_ID=... reset-firestore.mjs <reset-response.json>');
  process.exit(2);
}

const { baseline } = JSON.parse(readFileSync(file, 'utf8'));
if (!baseline?.reset_at_utc || !Array.isArray(baseline.covered_kv_prefixes)) {
  console.error('reset response has no baseline; refusing to write Firestore');
  process.exit(1);
}

const EPOCH_TTL_SECONDS = 604800; // 7 days, same as the edge function
const nowIso = baseline.reset_at_utc;
const epochExpireIso = new Date(new Date(nowIso).getTime() + EPOCH_TTL_SECONDS * 1000).toISOString();

async function write(docId, value, expireAtIso) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(GCP_PROJECT_ID)}/databases/(default)/documents/${encodeURIComponent(FIRESTORE_COLLECTION)}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${GCP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        value: { stringValue: value },
        expireAt: expireAtIso ? { timestampValue: expireAtIso } : { nullValue: null },
        updatedAt: { timestampValue: nowIso },
        labSlug: { stringValue: 'hub' }
      }
    })
  });
  if (!res.ok) throw new Error(`Firestore document write failed (${res.status}) for ${docId}`);
}

await write('hub:playground%3Av1%3Acanonical', JSON.stringify(baseline), null);
await write('hub:playground%3Av1%3Areset-epoch', JSON.stringify({ reset_at_utc: nowIso, prefixes: baseline.covered_kv_prefixes }), epochExpireIso);
console.log('Firestore canonical reset documents written (keyless).');
