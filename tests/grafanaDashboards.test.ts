import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
// @ts-expect-error plain ESM
import { buildAlertRules, buildDashboards } from '../infra/grafana/roleDashboards.mjs';
// @ts-expect-error plain ESM
import { buildAgentContentDashboard, buildWorkbenchDashboards } from '../infra/grafana/workbenchDashboards.mjs';
// @ts-expect-error plain ESM
import { buildTopologyDashboard } from '../infra/grafana/topologyDashboard.mjs';
// @ts-expect-error plain ESM
import { provision } from '../infra/grafana/provision-role-dashboards.mjs';
// @ts-expect-error plain ESM
import { provision as provisionObservability } from '../infra/grafana/provision-dashboard.mjs';

const balanced = (s: string) => { let p = 0, b = 0, c = 0; for (const ch of s) { if (ch === '(') p++; if (ch === ')') p--; if (ch === '[') b++; if (ch === ']') b--; if (ch === '{') c++; if (ch === '}') c--; if (p < 0 || b < 0 || c < 0) return false; } return !p && !b && !c; };

describe('role dashboards', () => {
  const dashboards = buildDashboards() as any[];
  it('covers the roles KB chose plus the executive one-pager, with unique uids and panel ids', () => {
    assert.deepEqual(dashboards.map((d) => d.uid), ['0trust-role-executive', '0trust-role-security', '0trust-role-engineering-sre', '0trust-role-auditor', '0trust-role-finops', '0trust-role-product-ux', '0trust-role-identity-admin']);
    for (const d of dashboards) {
      const ids = d.panels.map((p: any) => p.id);
      assert.equal(new Set(ids).size, ids.length, `${d.uid} has duplicate panel ids`);
      assert.ok(d.panels.length >= 9, `${d.uid} is thin`);
    }
  });
  it('queries are well formed and read the JSON body, never raw attribute names', () => {
    for (const d of dashboards) for (const p of d.panels) for (const t of p.targets) {
      const q = t.expr ?? t.query;
      assert.ok(typeof q === 'string' && q.length > 10, `${d.uid}/${p.title} has no query`);
      assert.ok(balanced(q), `${d.uid}/${p.title}: unbalanced query ${q}`);
      if (p.datasource.type === 'loki') assert.match(q, /service_name/, `${d.uid}/${p.title} has no stream selector`);
    }
  });
  it('panels do not overlap', () => {
    for (const d of dashboards) {
      const ps = d.panels.map((p: any) => p.gridPos);
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        assert.equal(overlap, false, `${d.uid}: ${d.panels[i].title} overlaps ${d.panels[j].title}`);
      }
    }
  });
  it('the auditor dashboard shows no tokens or raw ledger content and labels itself as not evidence', () => {
    const a = dashboards.find((d) => d.uid === '0trust-role-auditor');
    assert.match(a.description, /Evidence itself lives/);
    assert.doesNotMatch(JSON.stringify(a), /jws|\bsig\b|prev_hash/);
  });
});

describe('dashboard quality', () => {
  const dashboards = buildDashboards() as any[];
  it('every dashboard links to the other role dashboards and keeps one readable line per log event', () => {
    for (const d of dashboards) {
      assert.ok(d.links.some((l: any) => l.type === 'dashboards' && l.tags.includes('role')), `${d.uid} has no role links`);
      for (const p of d.panels.filter((q: any) => q.type === 'logs')) {
        const q = p.targets[0].expr as string;
        assert.match(q, /line_format/, `${d.uid}/${p.title} shows raw event bodies`);
      }
    }
  });
  it('bar charts with many possible series are capped', () => {
    const security = dashboards.find((d) => d.uid === '0trust-role-security');
    assert.match(security.panels.find((p: any) => p.title.startsWith('Top 5 denial')).targets[0].expr, /topk\(5/);
  });
  it('the executive page is a one-pager of six tiles', () => {
    const e = dashboards.find((d) => d.uid === '0trust-role-executive');
    assert.equal(e.panels.filter((p: any) => p.type === 'stat').length, 6);
  });
  it('the FinOps events-per-step query avoids functions LogQL lacks', () => {
    const f = dashboards.find((d) => d.uid === '0trust-role-finops');
    for (const p of f.panels) for (const t of p.targets) assert.doesNotMatch(t.expr, /clamp_min/);
  });
});

describe('alert rules', () => {
  const rules = buildAlertRules('folder') as any[];
  it('cover ledger failure, token outside CI, Turnstile spikes and a silent poller', () => {
    assert.deepEqual(rules.map((r) => r.uid), ['0trust-alert-ledger-append-failed', '0trust-alert-e2e-outside-ci', '0trust-alert-turnstile-errors', '0trust-alert-signin-poller-silent', '0trust-alert-agent-loop', '0trust-alert-agent-denied-spike', '0trust-alert-agent-new-tool']);
    for (const r of rules) { assert.equal(r.condition, 'C'); assert.ok(balanced(r.data[0].model.expr)); }
  });
  it('the silent poller alert fires on zero runs and on no data', () => {
    const r = rules.find((x) => x.uid === '0trust-alert-signin-poller-silent');
    assert.equal(r.noDataState, 'Alerting');
    assert.equal(r.data[2].model.conditions[0].evaluator.type, 'lt');
  });
});

describe('provisioner', () => {
  it('creates the folder, upserts dashboards and rules, and never makes anything public', async () => {
    const calls: string[] = [];
    const fetchImpl = async (u: string, init: any) => {
      const path = u.replace('https://g.example', '');
      calls.push(`${init.method} ${path}`);
      if (init.method === 'GET') return new Response('{}', { status: 404 });
      return new Response(JSON.stringify({ url: '/d/x' }), { status: 200 });
    };
    const urls = await provision({ url: 'https://g.example', token: 't', fetchImpl, log: () => {} });
    assert.equal(urls.length, 14);
    assert.ok(calls.includes('POST /api/folders'));
    assert.equal(calls.filter((c) => c === 'POST /api/dashboards/db').length, 14);
    assert.equal(calls.filter((c) => c === 'POST /api/v1/provisioning/alert-rules').length, 7);
    assert.ok(!calls.some((c) => c.includes('public-dashboards')));
  });
  it('dry run sends nothing', async () => {
    const calls: string[] = [];
    await provision({ url: 'https://g.example', token: 't', dryRun: true, log: () => {}, fetchImpl: (async (u: string, init: any) => { calls.push(init.method); return new Response('{}', { status: 404 }); }) as any });
    assert.ok(calls.every((m) => m === 'GET'));
  });
});

describe('observability dashboard provisioner', () => {
  const run = async (publish?: boolean) => {
    const calls: string[] = [];
    let uploaded: any;
    const fetchImpl = async (u: string, init: any) => {
      const path = u.replace('https://g.example', '');
      calls.push(`${init.method} ${path}`);
      if (path === '/api/datasources') {
        return Response.json([
          { type: 'loki', uid: 'grafanacloud-alert-state-history', name: 'grafanacloud-x-alert-state-history' },
          { type: 'loki', uid: 'grafanacloud-logs', name: 'grafanacloud-x-logs' },
          { type: 'tempo', uid: 'grafanacloud-traces', name: 'grafanacloud-x-traces' }
        ]);
      }
      if (path === '/api/dashboards/db') uploaded = JSON.parse(init.body).dashboard;
      if (init.method === 'GET') return new Response('{}', { status: 404 });
      return Response.json({ uid: 'zerotrust-dev-observability' });
    };
    await provisionObservability({ url: 'https://g.example', token: 't', publish, fetchImpl, log: () => {} });
    return { calls, uploaded };
  };

  it('points every log panel at the logs datasource, not alert state history', async () => {
    const { uploaded } = await run();
    const loki = uploaded.panels.filter((p: any) => p.datasource.type === 'loki');
    assert.ok(loki.length > 0);
    for (const p of loki) assert.equal(p.datasource.uid, 'grafanacloud-logs', p.title);
  });
  it('keeps the traces panel', async () => {
    const { uploaded } = await run();
    assert.ok(uploaded.panels.some((p: any) => p.title.startsWith('Recent Distributed Traces')));
  });
  it('makes nothing public unless asked', async () => {
    assert.ok(!(await run()).calls.some((c) => c.includes('public-dashboards')));
    assert.ok((await run(true)).calls.includes('POST /api/dashboards/uid/zerotrust-dev-observability/public-dashboards'));
  });
});

describe('workbench dashboards', () => {
  const dashboards = buildWorkbenchDashboards() as any[];
  it('one dashboard per workbench with unique uids and panel ids, linked to the role dashboards', () => {
    assert.equal(dashboards.length, 5);
    assert.equal(new Set(dashboards.map((d) => d.uid)).size, 5);
    for (const d of dashboards) {
      const ids = d.panels.map((p: any) => p.id);
      assert.equal(new Set(ids).size, ids.length, `${d.uid} has duplicate panel ids`);
      assert.ok(d.panels.length >= 12, `${d.uid} is thin`);
      assert.ok(d.links.some((l: any) => l.tags.includes('role')));
      assert.ok(d.tags.includes('workbench'));
    }
  });
  it('queries are balanced, name a stream or metric, and panels do not overlap', () => {
    for (const d of dashboards) {
      for (const p of d.panels) for (const t of p.targets) {
        const q = t.expr ?? t.query;
        assert.ok(typeof q === 'string' && balanced(q), `${d.uid}/${p.title}: bad query ${q}`);
        if (p.datasource.type === 'loki') assert.match(q, /service_name/, `${d.uid}/${p.title}`);
      }
      const ps = d.panels.map((p: any) => p.gridPos);
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        assert.equal(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, false, `${d.uid}: ${d.panels[i].title} overlaps ${d.panels[j].title}`);
      }
    }
  });
});

describe('agent content dashboard', () => {
  it('is separate from the role and workbench dashboards and reads only agent.content records', () => {
    const d = buildAgentContentDashboard() as any;
    assert.equal(d.uid, '0trust-agent-content');
    assert.ok(d.tags.includes('private'));
    for (const p of d.panels) assert.match(p.targets[0].expr, /agent\.content\/v1/);
    assert.ok(!buildDashboards().some((x: any) => x.uid === d.uid));
  });
});

describe('service topology dashboard', () => {
  const d = buildTopologyDashboard() as any;
  it('has a Tempo service map node graph and the identity layer, with unique panel ids and no overlap', () => {
    assert.equal(d.uid, '0trust-service-topology');
    assert.ok(d.panels.some((p: any) => p.type === 'nodeGraph' && p.targets[0].queryType === 'serviceMap'));
    assert.ok(d.panels.some((p: any) => /Cloudflare Access/.test(p.title)));
    const ids = d.panels.map((p: any) => p.id);
    assert.equal(new Set(ids).size, ids.length);
    const ps = d.panels.map((p: any) => p.gridPos);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      assert.equal(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, false);
    }
  });
});
