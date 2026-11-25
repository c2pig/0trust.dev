#!/usr/bin/env node
/**
 * Provision the 0trust.dev Zero Trust Observability dashboard in Grafana Cloud
 * and enable its read-only Public Dashboard.
 *
 * Required environment variables:
 *   GRAFANA_URL      e.g. https://c2pig.grafana.net
 *   GRAFANA_SA_TOKEN Grafana Service Account token with dashboards:write & public-dashboards:write
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const grafanaUrl = (process.env.GRAFANA_URL || '').trim().replace(/\/+$/, '');
const saToken = (process.env.GRAFANA_SA_TOKEN || '').trim();

if (!grafanaUrl || !saToken) {
  console.error('Error: GRAFANA_URL and GRAFANA_SA_TOKEN environment variables are required.');
  process.exit(1);
}

const dashboardPath = resolve(__dirname, 'dashboard-zero-trust-observability.json');
const dashboard = JSON.parse(readFileSync(dashboardPath, 'utf8'));

const headers = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${saToken}`
};

async function main() {
  const upsertRes = await fetch(`${grafanaUrl}/api/dashboards/db`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      dashboard,
      overwrite: true,
      message: 'Provision 0trust.dev Zero Trust Live Observability dashboard'
    })
  });

  if (!upsertRes.ok) {
    const errText = await upsertRes.text();
    console.error(`Failed to upsert dashboard (${upsertRes.status}): ${errText}`);
    process.exit(1);
  }

  const upsertData = await upsertRes.json();
  const uid = upsertData.uid || dashboard.uid;
  console.log(`Dashboard provisioned: uid=${uid}, url=${grafanaUrl}${upsertData.url || ''}`);

  const pubRes = await fetch(`${grafanaUrl}/api/dashboards/uid/${encodeURIComponent(uid)}/public-dashboards`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      isEnabled: true,
      timeSelectionEnabled: true,
      annotationsEnabled: false
    })
  });

  if (!pubRes.ok) {
    const errText = await pubRes.text();
    console.error(`Failed to enable public dashboard (${pubRes.status}): ${errText}`);
    process.exit(1);
  }

  const pubData = await pubRes.json();
  if (pubData.accessToken) {
    console.log(`Public Dashboard URL: ${grafanaUrl}/public-dashboards/${pubData.accessToken}`);
  } else {
    console.log('Public Dashboard enabled:', JSON.stringify(pubData));
  }
}

main().catch((err) => {
  console.error('Unexpected error provisioning Grafana dashboard:', err?.message || err);
  process.exit(1);
});
