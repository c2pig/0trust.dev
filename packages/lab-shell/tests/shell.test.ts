import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ApprovalDecisionCard,
  CodeProofBlock,
  DEFAULT_TURNSTILE_SITE_KEY,
  InspectionDrawer,
  LabBriefModal,
  LabLeaseGuard,
  LocatedStepBanner,
  RoleSwitcherBar,
  SegmentedControl,
  SelfDriveMissionStrip,
  StatusBadge,
  SurfaceCard,
  WorkbenchHeader,
  XRayTelemetryDrawer,
  fetchVerifiedUser
} from '../dist/index.js';
import { createLabViteConfig, resolveLabApiPort } from '../dist/vite.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, '..');

describe('@c2pig/lab-shell', () => {
  const origApiPort = process.env.API_PORT;

  afterEach(() => {
    if (origApiPort === undefined) delete process.env.API_PORT;
    else process.env.API_PORT = origApiPort;
  });

  it('emits compiled JS, .d.ts declarations, and bundled CSS assets in dist/', () => {
    const requiredFiles = [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/vite.js',
      'dist/vite.d.ts',
      'dist/ds/index.js',
      'dist/ds/index.d.ts',
      'dist/styles/tokens.css',
      'dist/styles/shell.css',
      'dist/styles/index.css'
    ];
    for (const rel of requiredFiles) {
      assert.equal(fs.existsSync(path.join(pkgRoot, rel)), true, `Missing ${rel}`);
    }
    const indexCss = fs.readFileSync(path.join(pkgRoot, 'dist/styles/index.css'), 'utf8');
    assert.ok(indexCss.includes("./tokens.css"));
    assert.ok(indexCss.includes("./shell.css"));
  });

  it('createLabViteConfig sets non-colliding API_PORT = localDevPort + 1000 and proxy headers', () => {
    delete process.env.API_PORT;
    assert.equal(resolveLabApiPort(5181), 6181);

    const cfg = createLabViteConfig({
      slug: 'secops-soar',
      localDevPort: 5181
    });
    assert.equal(cfg.base, '/secops-soar/');
    assert.equal(cfg.server?.port, 5181);
    assert.equal(cfg.preview?.port, 4181);
    // Loopback by default, so a dev server is never open to the local network unless asked.
    assert.equal(cfg.server?.host, '127.0.0.1');
    assert.equal(cfg.preview?.host, '127.0.0.1');
    assert.deepEqual(cfg.server?.proxy?.['/api'], {
      target: 'http://127.0.0.1:6181',
      changeOrigin: false,
      headers: {
        'x-forwarded-host': 'localhost:5181',
        'x-forwarded-proto': 'http'
      }
    });

    process.env.API_PORT = '7181';
    assert.equal(resolveLabApiPort(5181), 7181);
    assert.equal(resolveLabApiPort(5181, 8181), 8181);
  });

  it('fetchVerifiedUser calls only /api/auth/me by default and honors explicit fallbackEndpoint on 404', async () => {
    const calledUrls: string[] = [];
    const primaryOk = await fetchVerifiedUser({
      fetchImpl: (async (url: string | URL | Request) => {
        calledUrls.push(String(url));
        return new Response(
          JSON.stringify({ authenticated: true, name: 'Alice Tan', email: 'alice@example.com' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch
    });
    assert.deepEqual(calledUrls, ['/api/auth/me']);
    assert.deepEqual(primaryOk, {
      authenticated: true,
      name: 'Alice Tan',
      email: 'alice@example.com'
    });

    calledUrls.length = 0;
    const default404 = await fetchVerifiedUser({
      fetchImpl: (async (url: string | URL | Request) => {
        calledUrls.push(String(url));
        return new Response('Not Found', { status: 404 });
      }) as typeof fetch
    });
    assert.deepEqual(calledUrls, ['/api/auth/me']);
    assert.deepEqual(default404, { authenticated: false, name: null, email: null });

    calledUrls.length = 0;
    const explicitFallbackOk = await fetchVerifiedUser({
      fallbackEndpoint: '/api/custom/me',
      fetchImpl: (async (url: string | URL | Request) => {
        calledUrls.push(String(url));
        if (String(url) === '/api/auth/me') {
          return new Response('Not Found', { status: 404 });
        }
        return new Response(
          JSON.stringify({ authenticated: true, name: 'Custom User', email: 'custom@example.com' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch
    });
    assert.deepEqual(calledUrls, ['/api/auth/me', '/api/custom/me']);
    assert.deepEqual(explicitFallbackOk, {
      authenticated: true,
      name: 'Custom User',
      email: 'custom@example.com'
    });

    const htmlFallback = await fetchVerifiedUser({
      fetchImpl: (async () =>
        new Response('<html><body>SPA</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' }
        })) as typeof fetch
    });
    assert.deepEqual(htmlFallback, { authenticated: false, name: null, email: null });
  });

  it('renders shared components and ds/* primitives cleanly with React SSR', () => {
    assert.ok(DEFAULT_TURNSTILE_SITE_KEY.startsWith('0x'));

    const roleHtml = renderToStaticMarkup(
      React.createElement(RoleSwitcherBar, {
        seats: [
          { id: 'op', name: 'Tyler Brooks', roleLabel: 'Operator', appLabel: 'Portal' },
          {
            id: 'sec',
            name: 'Amina Diallo',
            roleLabel: 'SOC Lead',
            appLabel: 'SOAR Console',
            isAssignedSecurityRole: true
          }
        ],
        activeSeatId: 'sec',
        onSelectSeat: () => {},
        currentUserName: 'Jane Doe'
      })
    );
    assert.ok(roleHtml.includes('Jane Doe'));
    assert.ok(roleHtml.includes('SOC Lead (You)'));

    const briefHtml = renderToStaticMarkup(
      React.createElement(LabBriefModal, {
        open: true,
        onClose: () => {},
        title: 'Lab Brief · SecOps SOAR',
        subtitle: '2-Seat Incident War Room',
        scenariosContent: React.createElement('div', null, 'Scenario body'),
        objectiveContent: React.createElement('div', null, 'Objective body'),
        architectureContent: React.createElement('div', null, 'Architecture body')
      })
    );
    assert.ok(briefHtml.includes('Lab Brief · SecOps SOAR'));
    assert.ok(briefHtml.includes('1. Scenarios'));
    assert.ok(briefHtml.includes('Scenario body'));

    const xrayHtml = renderToStaticMarkup(
      React.createElement(XRayTelemetryDrawer, {
        spans: [],
        defaultExpanded: true
      })
    );
    assert.ok(xrayHtml.includes('X-RAY TELEMETRY'));

    const dsHtml = renderToStaticMarkup(
      React.createElement(
        SurfaceCard,
        { title: 'Card Title' },
        React.createElement(StatusBadge, { tone: 'allowed' }, 'ALLOWED'),
        React.createElement(CodeProofBlock, { code: '{"ok":true}', language: 'json' }),
        React.createElement(ApprovalDecisionCard, {
          title: 'JIT Request',
          requester: 'Maya',
          resource: 'ERP',
          statusLabel: 'PENDING'
        }),
        React.createElement(InspectionDrawer, {
          open: false,
          onClose: () => {},
          title: 'Inspect',
          children: null
        }),
        React.createElement(LabLeaseGuard, {
          labSlug: 'secops-soar',
          labTitle: 'SOAR',
          children: React.createElement('span', null, 'Protected')
        })
      )
    );
    assert.ok(dsHtml.includes('Card Title'));
    assert.ok(dsHtml.includes('ALLOWED'));
    assert.ok(dsHtml.includes('Checking lab bench availability'));

    const wbHtml = renderToStaticMarkup(
      React.createElement(
        'div',
        { className: 'wb-shell' },
        React.createElement(WorkbenchHeader, {
          title: 'SecOps · AI Analyst Agent',
          actions: React.createElement(SegmentedControl, {
            ariaLabel: 'Lab mode',
            value: 'self-drive',
            onChange: () => {},
            options: [
              { id: 'guided', label: 'Guided' },
              { id: 'self-drive', label: 'Self-drive' }
            ]
          })
        }),
        React.createElement(SelfDriveMissionStrip, {
          missions: [
            {
              id: 'm1',
              name: 'M1 · Triage',
              title: 'Triage mission',
              steps: [{ id: 's1', label: 'Replay burst', who: 'Sam', where: 'Analyst Desk' }]
            }
          ],
          earned: new Set(['s1'])
        }),
        React.createElement(LocatedStepBanner, {
          from: 'Replay credential stuffing burst',
          onBack: () => {}
        })
      )
    );
    assert.ok(wbHtml.includes('All Labs'));
    assert.ok(wbHtml.includes('Self-drive'));
    assert.ok(wbHtml.includes('Verified'));
    assert.ok(wbHtml.includes('Showing where to do:'));
    assert.ok(wbHtml.includes('Back to Guided'));
  });
});
