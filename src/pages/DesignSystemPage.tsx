import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  ApprovalDecisionCard,
  CodeProofBlock,
  InspectionDrawer,
  RoleSwitcherBar,
  StatusBadge,
  SurfaceCard,
  type RoleSeatItem,
  type StatusBadgeTone
} from '../shell';

export interface DesignSystemPageProps {
  onBackHome: () => void;
}

interface TokenSwatch {
  token: string;
  value: string;
  label: string;
}

const SURFACE_TOKENS: TokenSwatch[] = [
  { token: '--bg-canvas', value: '#f8fafc', label: 'Page Canvas' },
  { token: '--bg-surface', value: '#ffffff', label: 'Surface Card' },
  { token: '--bg-elevated', value: '#f1f5f9', label: 'Elevated Well' },
  { token: '--border-subtle', value: '#e2e8f0', label: 'Subtle Border' },
  { token: '--border-strong', value: '#cbd5e1', label: 'Strong Border' },
  { token: '--bg-code', value: '#0f172a', label: 'Code / Telemetry' }
];

const SEMANTIC_TOKENS: TokenSwatch[] = [
  { token: '--accent-primary', value: '#2563eb', label: 'Primary / Info' },
  { token: '--accent-emerald', value: '#059669', label: 'Allowed / Verified' },
  { token: '--accent-amber', value: '#d97706', label: 'Pending / Warn' },
  { token: '--accent-crimson', value: '#dc2626', label: 'Blocked / Critical' },
  { token: '--accent-neutral', value: '#64748b', label: 'Neutral / Inactive' }
];

interface TypographySpec {
  token: string;
  size: string;
  previous: string;
  weight: number;
  usage: string;
  sample: string;
  mono?: boolean;
}

const TYPOGRAPHY_TOKENS: TypographySpec[] = [
  { token: '--text-3xl', size: '37.5px', previous: '34px', weight: 800, usage: 'Desktop hero headline', sample: 'Zero Trust AI Architecture' },
  { token: '--text-2xl', size: '28.5px', previous: '26px', weight: 700, usage: 'Page titles (h1)', sample: '0trust.dev Design System' },
  { token: '--text-xl', size: '22px', previous: '20px', weight: 700, usage: 'Section headings (h2)', sample: 'Security Control Plane' },
  { token: '--text-lg', size: '17.5px', previous: '16px', weight: 700, usage: 'Drawer titles, brand mark', sample: 'Inspection Drawer' },
  { token: '--text-md', size: '16.5px', previous: '15px', weight: 700, usage: 'Card titles, hero lead', sample: 'SurfaceCard Header' },
  { token: '--text-base', size: '15.5px', previous: '14px', weight: 400, usage: 'Body default, table cells', sample: 'Default workbench body copy at +10% scale.' },
  { token: '--text-sm', size: '13.5px', previous: '12.5px', weight: 500, usage: 'Nav links, buttons, code proofs', sample: 'GET /api/workforce-journey/config · 200 OK', mono: true },
  { token: '--text-xs', size: '12.5px', previous: '11.5px', weight: 600, usage: 'StatusBadge, table headers, timestamps', sample: '2026-12-03T22:40:00Z · 14ms', mono: true },
  { token: '--text-2xs', size: '11.5px', previous: '10.5px', weight: 600, usage: 'Code language tags, compact pills', sample: 'JSON · TABULAR', mono: true }
];

interface DemoSignalRow {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  outcome: string;
  tone: StatusBadgeTone;
  latencyMs: number;
  proof: string;
}

const DEMO_SIGNALS: DemoSignalRow[] = [
  {
    id: 'sig-101',
    timestamp: '2026-12-03T21:40:12Z',
    actor: 'agent-copilot@0trust.dev',
    action: 'mcp.tool.erp_release_order',
    outcome: '403 Forbidden: CISO signature required',
    tone: 'blocked',
    latencyMs: 14,
    proof: JSON.stringify(
      {
        decision: 'DENY',
        policy: 'mcp.financial.hitl_threshold',
        amount_usd: 45000,
        threshold_usd: 10000,
        traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'
      },
      null,
      2
    )
  },
  {
    id: 'sig-102',
    timestamp: '2026-12-03T21:41:03Z',
    actor: 'elena.vance@0trust.dev',
    action: 'servicenow.hitl.approve',
    outcome: 'Allowed',
    tone: 'allowed',
    latencyMs: 38,
    proof: JSON.stringify(
      {
        decision: 'ALLOW',
        approver: 'elena.vance@0trust.dev',
        fido2_verified: true,
        ttl_seconds: 300
      },
      null,
      2
    )
  },
  {
    id: 'sig-103',
    timestamp: '2026-12-03T21:41:44Z',
    actor: 'ci-runner@github-oidc',
    action: 'opa.gate.sbom_attestation',
    outcome: 'Pending Approval',
    tone: 'warn',
    latencyMs: 22,
    proof: JSON.stringify(
      {
        decision: 'HOLD',
        reason: 'cosign_bundle_pending_rekor_inclusion',
        repo: 'c2pig/0trust-lab-devsecops-gatekeeper'
      },
      null,
      2
    )
  }
];

const DEMO_SEATS: RoleSeatItem<'ops' | 'sec' | 'ciso'>[] = [
  {
    id: 'ops',
    name: 'Sarah Chen',
    roleLabel: 'Sales Ops',
    appLabel: 'CRM + Copilot',
    badge: { text: 'Active', tone: 'blue' }
  },
  {
    id: 'sec',
    name: 'Marcus Thorne',
    roleLabel: 'AI Security',
    appLabel: 'MCP Policy Console',
    badge: { text: '1 Alert', tone: 'crimson', pulse: true }
  },
  {
    id: 'ciso',
    name: 'Elena Vance',
    roleLabel: 'Finance Approver',
    appLabel: 'Approval Vault',
    badge: { text: '1 Pending', tone: 'amber' }
  }
];

export const DesignSystemPage: React.FC<DesignSystemPageProps> = ({ onBackHome }) => {
  const [activeSeat, setActiveSeat] = useState<'ops' | 'sec' | 'ciso'>('sec');
  const [selectedSignal, setSelectedSignal] = useState<DemoSignalRow | null>(null);
  const [approvalState, setApprovalState] = useState<'warn' | 'allowed' | 'blocked'>('warn');
  const [demoMode, setDemoMode] = useState<'guided' | 'self-drive'>('self-drive');

  return (
    <main className="page-container">
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onBackHome}
            style={{ marginBottom: '12px' }}
          >
            <ArrowLeft size={14} />
            <span>Back to Overview</span>
          </button>
          <h1 className="section-title" style={{ fontSize: '26px' }}>
            0trust.dev Design System
          </h1>
          <p className="section-subtitle">
            Clinical Security Workbench — Light-first surfaces with dark-reserved code &amp; telemetry
            blocks. Canonical spec in <code>DESIGN.md</code>.
          </p>
        </div>
        <StatusBadge tone="info" dot>
          v1.0 · Light-First
        </StatusBadge>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* 1. Color Tokens */}
        <SurfaceCard
          title="1. Surface & Semantic Tokens"
          subtitle="Defined in src/styles/tokens.css and synced across all 9 lab repositories."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <h4 className="ds-approval-meta-label" style={{ marginBottom: '10px' }}>
                Surfaces &amp; Borders
              </h4>
              <div className="ds-showcase-grid">
                {SURFACE_TOKENS.map((item) => (
                  <div key={item.token} className="ds-swatch">
                    <div
                      className="ds-swatch-color"
                      style={{ backgroundColor: `var(${item.token})` }}
                    />
                    <div className="ds-swatch-meta">
                      <div className="ds-swatch-name">{item.token}</div>
                      <div className="ds-swatch-value">
                        {item.value} · {item.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="ds-approval-meta-label" style={{ marginBottom: '10px' }}>
                Semantic Status Accents
              </h4>
              <div className="ds-showcase-grid">
                {SEMANTIC_TOKENS.map((item) => (
                  <div key={item.token} className="ds-swatch">
                    <div
                      className="ds-swatch-color"
                      style={{ backgroundColor: `var(${item.token})` }}
                    />
                    <div className="ds-swatch-meta">
                      <div className="ds-swatch-name">{item.token}</div>
                      <div className="ds-swatch-value">
                        {item.value} · {item.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* 2. Typography & Type Scale (+10%) */}
        <SurfaceCard
          title="2. Typography & Type Scale (+10%)"
          subtitle="Inter (--font-sans) + JetBrains Mono (--font-mono) with tabular numerals. Baseline scaled +10% (14px → 15.5px)."
          flush
        >
          <table className="data-table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Size (+10%)</th>
                <th>Prev</th>
                <th>Weight</th>
                <th>Usage</th>
                <th>Specimen</th>
              </tr>
            </thead>
            <tbody>
              {TYPOGRAPHY_TOKENS.map((item) => (
                <tr key={item.token}>
                  <td className="mono">{item.token}</td>
                  <td className="mono tabular">{item.size}</td>
                  <td className="mono tabular" style={{ color: 'var(--text-muted)' }}>
                    {item.previous}
                  </td>
                  <td className="mono tabular">{item.weight}</td>
                  <td>{item.usage}</td>
                  <td>
                    <span
                      className={item.mono ? 'mono tabular' : ''}
                      style={{
                        fontSize: `var(${item.token})`,
                        fontWeight: item.weight,
                        lineHeight: 'var(--leading-snug)',
                        color: 'var(--text-primary)'
                      }}
                    >
                      {item.sample}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>

        {/* 3. Badges & Buttons */}
        <SurfaceCard
          title="3. StatusBadges & Controls"
          subtitle="System-native outcome labels only — no synthetic tutorial theater."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <StatusBadge tone="allowed" dot>
                Allowed
              </StatusBadge>
              <StatusBadge tone="blocked" dot>
                403 Forbidden
              </StatusBadge>
              <StatusBadge tone="warn" dot pulse>
                Pending Approval
              </StatusBadge>
              <StatusBadge tone="info">Checks passed</StatusBadge>
              <StatusBadge tone="neutral" mono>
                TTL 3600s
              </StatusBadge>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <button type="button" className="btn btn-primary">
                Primary Action
              </button>
              <button type="button" className="btn btn-secondary">
                Secondary
              </button>
              <button type="button" className="btn btn-emerald">
                Approve &amp; Sign
              </button>
              <button type="button" className="btn btn-danger">
                Revoke Session
              </button>
              <div className="ds-segmented" role="group" aria-label="Lab mode preview">
                {(['guided', 'self-drive'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={demoMode === m}
                    className={`ds-segmented-btn ${demoMode === m ? 'is-active' : ''}`}
                    onClick={() => setDemoMode(m)}
                  >
                    {m === 'guided' ? 'Guided' : 'Self-drive'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* 4. RoleSwitcherBar */}
        <SurfaceCard
          title="4. RoleSwitcherBar (Multi-Seat Switcher)"
          subtitle="Shared across Archetypes A–D via @0trust/lab-shell."
        >
          <RoleSwitcherBar
            seats={DEMO_SEATS}
            activeSeatId={activeSeat}
            onSelectSeat={setActiveSeat}
          />
        </SurfaceCard>

        {/* 5. Signals Table + InspectionDrawer */}
        <SurfaceCard
          title="5. Progressive Disclosure (Signals → Analyze → Act)"
          subtitle="Click any row to open the right-docked InspectionDrawer."
          flush
        >
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Outcome</th>
                <th>Latency</th>
              </tr>
            </thead>
            <tbody>
              {DEMO_SIGNALS.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedSignal(row)}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="mono tabular">{row.timestamp}</td>
                  <td className="mono">{row.actor}</td>
                  <td className="mono">{row.action}</td>
                  <td>
                    <StatusBadge tone={row.tone} size="sm" dot>
                      {row.outcome}
                    </StatusBadge>
                  </td>
                  <td className="mono tabular">{row.latencyMs}ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SurfaceCard>

        {/* 5. ApprovalDecisionCard + CodeProofBlock */}
        <div className="grid-2">
          <ApprovalDecisionCard
            title="Release ERP Payment Order #ORD-8841"
            requester="Sarah Chen (Sales Ops Copilot)"
            resource="erp://treasury/orders/ORD-8841"
            justification="Transaction exceeds $10,000 autonomous limit ($45,000 USD). Requires FIDO2-backed HITL co-signature."
            timestamp="2026-12-03T21:40:12Z"
            statusLabel={
              approvalState === 'allowed'
                ? 'Approved'
                : approvalState === 'blocked'
                  ? 'Rejected'
                  : 'Pending Approval'
            }
            statusTone={approvalState}
            actions={
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setApprovalState('warn')}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setApprovalState('blocked')}
                >
                  <ShieldAlert size={14} />
                  <span>Deny</span>
                </button>
                <button
                  type="button"
                  className="btn btn-emerald btn-sm"
                  onClick={() => setApprovalState('allowed')}
                >
                  <CheckCircle2 size={14} />
                  <span>Approve</span>
                </button>
              </>
            }
          />

          <CodeProofBlock
            title="decoded-id-jag.json"
            language="json"
            code={JSON.stringify(
              {
                iss: 'https://auth0.0trust.dev/',
                sub: 'agent:copilot-erp-01',
                act: { sub: 'sarah.chen@0trust.dev' },
                scope: 'erp:order:read',
                hitl_required: true
              },
              null,
              2
            )}
          />
        </div>
      </div>

      <InspectionDrawer
        open={Boolean(selectedSignal)}
        onClose={() => setSelectedSignal(null)}
        title={selectedSignal?.action ?? ''}
        subtitle={selectedSignal ? `${selectedSignal.actor} · ${selectedSignal.timestamp}` : ''}
        badge={
          selectedSignal ? (
            <StatusBadge tone={selectedSignal.tone} dot>
              {selectedSignal.outcome}
            </StatusBadge>
          ) : null
        }
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedSignal(null)}
          >
            Close
          </button>
        }
      >
        {selectedSignal && (
          <>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Right-docked inspection sidebar for Blueprint §3.1 observability &amp; triage seats.
            </p>
            <CodeProofBlock
              title="event-attributes.json"
              language="json"
              code={selectedSignal.proof}
            />
          </>
        )}
      </InspectionDrawer>
    </main>
  );
};
