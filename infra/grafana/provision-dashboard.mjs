#!/usr/bin/env node
/**
 * Provision the 0trust.dev Zero Trust Observability dashboard in Grafana Cloud
 * and enable its read-only Public Dashboard.
 *
 * Required environment variables:
 *   GRAFANA_URL      e.g. https://c2pig.grafana.net
 *   GRAFANA_SA_TOKEN Grafana Service Account token with dashboards:write (& public-dashboards:write for PUBLIC_DASHBOARD)
 * Optional:
 *   PUBLIC_DASHBOARD=true  also create/update the read-only Public Dashboard link (off by default: it exposes the log stream).
 * Panels that exist only in Grafana (added in the UI) are kept; panels in the repo file win by id.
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

async function resolveDatasourceUids() {
  const fallback = {
    lokiUid: 'grafanacloud-logs',
    tempoUid: 'grafanacloud-traces',
    tempoName: 'grafanacloud-traces'
  };

  try {
    const res = await fetch(`${grafanaUrl}/api/datasources`, { headers });
    if (!res.ok) {
      console.warn(`Could not list datasources (${res.status}); using default UIDs.`);
      return fallback;
    }
    const datasources = await res.json();
    if (!Array.isArray(datasources)) return fallback;

    // Grafana Cloud also exposes the alert state history as a loki datasource: never pick that one.
    const lokiDs =
      datasources.find((ds) => ds?.type === 'loki' && ds.uid === 'grafanacloud-logs') ||
      datasources.find((ds) => ds?.type === 'loki' && !/alert|state-history/i.test(`${ds.uid} ${ds.name}`));
    const tempoDs = datasources.find((ds) => ds?.type === 'tempo');

    return {
      lokiUid: lokiDs?.uid || fallback.lokiUid,
      tempoUid: tempoDs?.uid || fallback.tempoUid,
      tempoName: tempoDs?.name || fallback.tempoName
    };
  } catch (err) {
    console.warn(`Datasource lookup failed (${err?.message || err}); using default UIDs.`);
    return fallback;
  }
}

function applyDatasourceUids(dash, { lokiUid, tempoUid, tempoName }) {
  for (const panel of dash.panels || []) {
    if (panel?.datasource?.type === 'loki') {
      panel.datasource.uid = lokiUid;
    }
    for (const link of panel?.fieldConfig?.defaults?.links || []) {
      if (link?.internal?.datasourceUid) {
        link.internal.datasourceUid = tempoUid;
        link.internal.datasourceName = tempoName;
      }
    }
  }
}

async function main() {
  const dsUids = await resolveDatasourceUids();
  applyDatasourceUids(dashboard, dsUids);
  console.log(`Resolved datasources: loki=${dsUids.lokiUid}, tempo=${dsUids.tempoUid}`);

  // Keep panels that exist only in Grafana (for example ones added in the UI) instead of deleting them on overwrite.
  try {
    const cur = await fetch(`${grafanaUrl}/api/dashboards/uid/${encodeURIComponent(dashboard.uid)}`, { headers });
    if (cur.ok) {
      const live = (await cur.json())?.dashboard?.panels || [];
      const repoIds = new Set(dashboard.panels.map((p) => p.id));
      const repoTitles = new Set(dashboard.panels.map((p) => p.title));
      const extra = live.filter((p) => !repoIds.has(p.id) && !repoTitles.has(p.title));
      if (extra.length) {
        const maxId = Math.max(0, ...dashboard.panels.map((p) => p.id));
        const bottom = Math.max(0, ...dashboard.panels.map((p) => (p.gridPos?.y ?? 0) + (p.gridPos?.h ?? 0)));
        extra.forEach((p, i) => dashboard.panels.push({ ...p, id: maxId + 1 + i, gridPos: { ...p.gridPos, y: bottom } }));
        console.log(`Kept ${extra.length} Grafana-only panel(s): ${extra.map((p) => p.title).join(', ')}`);
      }
    }
  } catch (err) {
    console.warn(`Could not read the live dashboard (${err?.message || err}); Grafana-only panels may be overwritten.`);
  }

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

  if (process.env.PUBLIC_DASHBOARD !== 'true') {
    console.log('Public Dashboard left unchanged (set PUBLIC_DASHBOARD=true to create or update it).');
    return;
  }

  const pubEndpoint = `${grafanaUrl}/api/dashboards/uid/${encodeURIComponent(uid)}/public-dashboards`;
  const desiredPubConfig = {
    isEnabled: true,
    timeSelectionEnabled: true,
    annotationsEnabled: false
  };

  const existingPubRes = await fetch(pubEndpoint, { method: 'GET', headers });
  let pubRes;
  if (existingPubRes.ok) {
    const existingPub = await existingPubRes.json();
    const patchUrl = existingPub?.uid
      ? `${pubEndpoint}/${encodeURIComponent(existingPub.uid)}`
      : pubEndpoint;
    pubRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(desiredPubConfig)
    });
  } else if (existingPubRes.status === 404) {
    pubRes = await fetch(pubEndpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(desiredPubConfig)
    });
  } else {
    const errText = await existingPubRes.text();
    console.error(`Failed to check public dashboard (${existingPubRes.status}): ${errText}`);
    process.exit(1);
  }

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
