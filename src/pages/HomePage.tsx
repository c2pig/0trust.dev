import React, { useState } from 'react';
import {
  PILLAR_REPOSITORIES,
  PillarRepository,
  VALUE_STREAMS,
  ValueStreamContract
} from '../contracts/ecosystemContracts';

export interface HomePageProps {
  onLaunchExperience: () => void;
  onOpenInfraModal: () => void;
}

const CANONICAL_STAGE_LABELS: Record<ValueStreamContract['id'], string[]> = {
  'agentic-transaction': [
    'Stage 1: Okta ID-JAG & GCP↔AWS OBO',
    'Stage 2: MCP Policy Proxy (RBAC/DLP/HITL)',
    'Stage 3: ServiceNow Order-to-Cash Bedrock HITL'
  ],
  'workforce-journey': [
    'Stage 1: SCIM 2.0, JML & 15m JIT PAM',
    'Stage 2: Cloudflare One CASB, SASE & Shadow AI DLP',
    'Stage 3: Okta ITP, SSF/CAEP & Universal Logout'
  ],
  'secops-resilience': [
    'Stage 1: SLSA L3, Sigstore Cosign & CycloneDX AI-BOM',
    'Stage 2: Indirect Prompt Injection & Canary Tripwires',
    'Stage 3: 3-Tier Agentic Kill Switch'
  ]
};

function toCanonicalGithubUrl(repo: PillarRepository): string {
  return `https://github.com/c2pig/${repo.name}`;
}

export const HomePage: React.FC<HomePageProps> = ({
  onLaunchExperience,
  onOpenInfraModal
}) => {
  const [previewStreamId, setPreviewStreamId] = useState<'workforce-journey' | 'secops-resilience' | null>(
    null
  );

  const corePillars = PILLAR_REPOSITORIES.slice(0, 5);
  const specializedRepos = PILLAR_REPOSITORIES.slice(5);

  return (
    <main className="page-container">
      {/* Executive Hero Section */}
      <section className="hero-section" aria-labelledby="hero-heading">
        <div className="hero-eyebrow">
          ENTERPRISE ZERO TRUST AI &amp; CLOUD SECURITY ARCHITECTURE // 0TRUST.DEV
        </div>
        <h1 id="hero-heading" className="hero-title">
          AI Security is an Identity &amp; Access Management Problem.
        </h1>
        <p className="hero-lead">
          As enterprises transition from passive chatbots to autonomous agents operating directly
          against core systems of record (ERP, IAM, Cloud Control Planes), granting LLMs broad
          service keys or forwarding raw user tokens creates the{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            Confused Deputy vulnerability at machine speed
          </strong>
          . This portfolio demonstrates a defense-in-depth production architecture uniting{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            cryptographic delegation (Okta ID-JAG / Cross-Cloud OBO)
          </strong>
          ,{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            runtime Model Context Protocol (MCP) policy interception
          </strong>
          , and{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            deterministic Human-in-the-Loop (HITL) release gates
          </strong>
          .
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-emerald"
            onClick={onLaunchExperience}
            style={{ padding: '10px 18px', fontSize: '13.5px' }}
          >
            Launch Value Stream 1: Autonomous Agent Transaction →
          </button>

          <button
            type="button"
            className="btn"
            onClick={onOpenInfraModal}
            style={{ padding: '10px 16px', fontSize: '13px' }}
          >
            Inspect IaC &amp; Weekly Reset Operating Model
          </button>

          <a
            href="https://github.com/c2pig/0trust.dev/blob/main/docs/EXPERIENCE_BLUEPRINT.md"
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
            style={{ padding: '10px 16px', fontSize: '13px' }}
          >
            <span>Read EXPERIENCE_BLUEPRINT.md</span>
            <span className="mono" aria-hidden="true">
              ↗
            </span>
          </a>
        </div>
      </section>

      {/* Section 1: The 3 End-to-End Value Stream Playgrounds */}
      <section style={{ marginBottom: '44px' }} aria-labelledby="value-streams-heading">
        <div className="section-header">
          <div>
            <h2 id="value-streams-heading" className="section-title">
              1. The 3 End-to-End Value Stream Playgrounds
            </h2>
            <p className="section-subtitle">
              3 Journeys × 3 Stages = 9 Enterprise AI &amp; Cloud Security Capabilities linked by a
              single forensic <code>correlation_id</code>
            </p>
          </div>
          <span className="badge badge-cyan">3 JOURNEYS × 3 STAGES = 9 CAPABILITIES</span>
        </div>

        <div className="grid-3">
          {VALUE_STREAMS.map((stream) => {
            const isLive = stream.id === 'agentic-transaction';
            const stages = CANONICAL_STAGE_LABELS[stream.id] ?? stream.stages;

            return (
              <article
                key={stream.id}
                className={`surface-card ${isLive ? 'surface-card-active' : ''}`}
                style={{ gap: '16px' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <code
                      style={{
                        fontSize: '12px',
                        color: isLive ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                        fontWeight: 600
                      }}
                    >
                      {stream.route}
                    </code>
                    {isLive ? (
                      <span className="badge badge-emerald">LIVE INTERACTIVE PLAYGROUND</span>
                    ) : (
                      <span className="badge badge-cyan">ARCHITECTURE BLUEPRINT</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {stream.id === 'agentic-transaction' &&
                      'Value Stream 1 (/agentic-transaction) — Autonomous Agent Transaction'}
                    {stream.id === 'workforce-journey' &&
                      'Value Stream 2 (/workforce-journey) — Workforce-to-Edge Zero Trust'}
                    {stream.id === 'secops-resilience' &&
                      'Value Stream 3 (/secops-resilience) — AI Supply Chain & Runtime Kill Switch'}
                  </h3>

                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {stream.summary}
                  </p>

                  {/* 3-Stage Pipeline Breakdown */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      padding: '12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-code)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div
                      className="mono"
                      style={{
                        fontSize: '10.5px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--text-muted)',
                        marginBottom: '2px'
                      }}
                    >
                      3-Stage Execution Chain
                    </div>
                    {stages.map((stageLabel, idx) => (
                      <div
                        key={stageLabel}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          fontSize: '12px',
                          color: 'var(--text-primary)'
                        }}
                      >
                        <span
                          className="mono"
                          style={{
                            color: isLive ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                            fontWeight: 600
                          }}
                        >
                          {idx + 1}.
                        </span>
                        <span>{stageLabel}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Footer per Value Stream */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {stream.id === 'agentic-transaction' && (
                    <button
                      type="button"
                      className="btn btn-emerald"
                      onClick={onLaunchExperience}
                      style={{ width: '100%', padding: '9px 14px' }}
                    >
                      Open Interactive 3-Pane Playground →
                    </button>
                  )}

                  {stream.id === 'workforce-journey' && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <a
                        href="https://github.com/c2pig/iam-demo"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm"
                        style={{ flex: 1 }}
                      >
                        <span>Repo: iam-demo</span>
                        <span className="mono">↗</span>
                      </a>
                      <a
                        href="https://github.com/c2pig/managed-infrastructure"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm"
                        style={{ flex: 1 }}
                      >
                        <span>Repo: managed-infrastructure</span>
                        <span className="mono">↗</span>
                      </a>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => setPreviewStreamId('workforce-journey')}
                      >
                        Inspect Workforce-to-Edge Stage Architecture
                      </button>
                    </div>
                  )}

                  {stream.id === 'secops-resilience' && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ width: '100%' }}
                        onClick={() => setPreviewStreamId('secops-resilience')}
                      >
                        Preview 3-Tier Kill Switch &amp; AI-BOM Architecture
                      </button>
                      <a
                        href="https://github.com/c2pig/quality-gate-demo"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm"
                        style={{ flex: 1 }}
                      >
                        <span>quality-gate-demo</span>
                        <span className="mono">↗</span>
                      </a>
                      <a
                        href="https://github.com/c2pig/agent-governance"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm"
                        style={{ flex: 1 }}
                      >
                        <span>agent-governance</span>
                        <span className="mono">↗</span>
                      </a>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: The 5 Core Ecosystem Pillars & Specialized Security Repositories */}
      <section style={{ marginBottom: '44px' }} aria-labelledby="pillars-heading">
        <div className="section-header">
          <div>
            <h2 id="pillars-heading" className="section-title">
              2. The 5 Core Ecosystem Pillars &amp; Specialized Security Repositories
            </h2>
            <p className="section-subtitle">
              Production proof-of-concept repositories enforcing cross-cloud OBO federation, workforce
              IGA, MCP runtime governance, ServiceNow HITL workflows, and modular Terraform HCL
            </p>
          </div>
          <span className="badge badge-emerald">
            {PILLAR_REPOSITORIES.length} VERIFIED REPOSITORIES
          </span>
        </div>

        {/* Core 5 Pillars */}
        <div className="grid-3" style={{ marginBottom: '22px' }}>
          {corePillars.map((repo) => {
            const githubUrl = toCanonicalGithubUrl(repo);
            return (
              <article key={repo.name} className="surface-card" style={{ gap: '14px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <span className="badge badge-emerald">{repo.status.replace('_', ' ')}</span>
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mono"
                      style={{ fontSize: '12px', fontWeight: 600 }}
                    >
                      c2pig/{repo.name} ↗
                    </a>
                  </div>

                  <div>
                    <div
                      className="mono"
                      style={{ fontSize: '11px', color: 'var(--accent-primary)', marginBottom: '2px' }}
                    >
                      {repo.pillar}
                    </div>
                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'inherit' }}
                      >
                        {repo.name}
                      </a>
                    </h3>
                  </div>

                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {repo.summary}
                  </p>

                  <div
                    style={{
                      padding: '10px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-code)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px'
                    }}
                  >
                    <span
                      className="mono"
                      style={{
                        fontSize: '10.5px',
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)'
                      }}
                    >
                      Enforced Security Invariants
                    </span>
                    {repo.invariants.map((inv) => (
                      <div
                        key={inv}
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--text-secondary)',
                          display: 'flex',
                          gap: '6px',
                          alignItems: 'flex-start'
                        }}
                      >
                        <span style={{ color: 'var(--accent-emerald)' }}>✓</span>
                        <span>{inv}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {repo.techStack.map((tag) => (
                      <span key={tag} className="badge">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                    style={{ width: '100%' }}
                  >
                    <span>Inspect Repository on GitHub</span>
                    <span className="mono">↗</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Specialized Security & AI Evaluation Repositories */}
        <div style={{ marginBottom: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Specialized Offensive Simulation, AI Evaluation &amp; Supply Chain Repositories
          </h3>
        </div>
        <div className="grid-2">
          {specializedRepos.map((repo) => {
            const githubUrl = toCanonicalGithubUrl(repo);
            return (
              <article key={repo.name} className="surface-card" style={{ gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <span className="badge badge-cyan">{repo.pillar}</span>
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mono"
                      style={{ fontSize: '12px', fontWeight: 600 }}
                    >
                      c2pig/{repo.name} ↗
                    </a>
                  </div>

                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    {repo.summary}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {repo.invariants.map((inv) => (
                      <div
                        key={inv}
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--text-secondary)',
                          display: 'flex',
                          gap: '6px'
                        }}
                      >
                        <span style={{ color: 'var(--accent-primary)' }}>•</span>
                        <span>{inv}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {repo.techStack.map((tag) => (
                      <span key={tag} className="badge">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    GitHub ↗
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Architectural Security Invariants & Operating Model Footer */}
      <section aria-labelledby="invariants-heading">
        <div className="section-header">
          <div>
            <h2 id="invariants-heading" className="section-title">
              3. Architectural Security Invariants &amp; Operating Model
            </h2>
            <p className="section-subtitle">
              Non-negotiable cryptographic and runtime guardrails enforced across every repository in
              the <code>0trust.dev</code> ecosystem
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={onOpenInfraModal}>
            Inspect Terraform &amp; Weekly Reset Contract →
          </button>
        </div>

        <div className="grid-2" style={{ marginBottom: '24px' }}>
          <div className="surface-card" style={{ gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-emerald">INVARIANT 01 // LEAST AGENCY</span>
              <code style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                policies/tool-allowlist.json
              </code>
            </div>
            <h3 style={{ fontSize: '14.5px', fontWeight: 600 }}>
              Least Agency &amp; Persona-Scoped Tool Bindings
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Autonomous agents are granted only the minimum MCP tool bindings and IAM role scopes
              required for their active persona (<code>erp-operator</code> vs.{' '}
              <code>support-agent</code>). High-value mutations exceeding <code>$200.00</code> cannot
              self-approve and deterministically halt for Human-in-the-Loop sign-off.
            </p>
          </div>

          <div className="surface-card" style={{ gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-emerald">INVARIANT 02 // TOKEN STRIPPING</span>
              <code style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                RFC 8693 oauth-id-jag+jwt
              </code>
            </div>
            <h3 style={{ fontSize: '14.5px', fontWeight: 600 }}>
              Never Forward Raw User Tokens
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              User session credentials (Auth0 bearer JWTs, SSO cookies) are terminated at the Cloud Run
              frontdoor perimeter. Downstream hops exchange context for audience-constrained{' '}
              <code>oauth-id-jag+jwt</code> assertions and short-lived AWS STS WebIdentity sessions.
            </p>
          </div>

          <div className="surface-card" style={{ gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-emerald">INVARIANT 03 // DEFAULT-DENY EGRESS</span>
              <code style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                MCP Interceptor + DLP
              </code>
            </div>
            <h3 style={{ fontSize: '14.5px', fontWeight: 600 }}>
              Default-Deny Agent Egress &amp; Inline Payload DLP
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Agents operating in cloud runtimes cannot establish arbitrary outbound connections or leak
              sensitive secrets. Every JSON-RPC <code>tools/call</code> is inspected for bearer tokens,
              SSNs, and PANs before reaching downstream ERP or cloud APIs.
            </p>
          </div>

          <div className="surface-card" style={{ gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-emerald">INVARIANT 04 // FORENSIC TRACEABILITY</span>
              <code style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                correlation_id + traceparent
              </code>
            </div>
            <h3 style={{ fontSize: '14.5px', fontWeight: 600 }}>
              End-to-End Cross-Cloud Forensic Traceability
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Every state mutation carries a cryptographically joined{' '}
              <code>correlation_id</code>, W3C <code>traceparent</code>, and{' '}
              <code>x-amzn-requestid</code> across Okta System Log, GCP Cloud Trace, AWS CloudTrail,
              and ServiceNow <code>sys_audit</code> tables.
            </p>
          </div>
        </div>

        {/* Operating Model Footer */}
        <footer
          className="surface-card"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            backgroundColor: 'var(--bg-elevated)'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontWeight: 600, fontSize: '13px' }}>
              0trust.dev — Enterprise Zero Trust Architecture &amp; Autonomous AI Agent Systems
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Backed by modular Terraform HCL (<code>managed-infrastructure</code>), $0.00/mo free-tier
              serverless isolation, and automated Sunday <code>00:00 UTC</code> stateful resets.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={onOpenInfraModal}>
              Operating Model &amp; IaC Contract
            </button>
            <a
              href="https://github.com/c2pig/0trust.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
            >
              GitHub @c2pig/0trust.dev ↗
            </a>
          </div>
        </footer>
      </section>

      {/* Architecture Preview Modal for Value Stream 2 & Value Stream 3 */}
      {previewStreamId && (
        <div
          className="modal-backdrop"
          onClick={() => setPreviewStreamId(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="stream-preview-title"
        >
          <div className="modal-window" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="badge badge-cyan">
                  {previewStreamId === 'secops-resilience'
                    ? 'VALUE STREAM 3 // SECOPS & KILL SWITCH'
                    : 'VALUE STREAM 2 // WORKFORCE-TO-EDGE'}
                </span>
                <h2 id="stream-preview-title" style={{ fontSize: '15px', fontWeight: 600 }}>
                  {previewStreamId === 'secops-resilience'
                    ? 'AI Supply Chain (SLSA L3 / AI-BOM) & 3-Tier Runtime Kill Switch'
                    : 'Workforce-to-Edge Zero Trust (SCIM 2.0 -> Cloudflare SASE -> Okta ITP)'}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPreviewStreamId(null)}
              >
                ✕ Close
              </button>
            </div>

            <div className="modal-body">
              {previewStreamId === 'secops-resilience' ? (
                <>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    Value Stream 3 (<code>/secops-resilience</code>) pairs pre-deployment cryptographic
                    provenance (<em>&ldquo;Trust what you deploy&rdquo;</em>) with millisecond runtime
                    containment (<em>&ldquo;Kill it when compromised&rdquo;</em>):
                  </p>
                  <pre className="code-block">
                    {`[STAGE 1: PATH-TO-PRODUCTION ADMISSION GATE]
  ├─ Git Commit Signature + Hermetic GitHub Actions OIDC Build
  ├─ Sigstore Cosign Keyless Signing (Rekor Transparency Log)
  └─ CycloneDX AI-BOM Verification (Pins Bedrock Model ID + System Prompt SHA-256 + MCP Tool Digest)

[STAGE 2: RUNTIME ANOMALY & CANARY TRIPWIRES]
  ├─ Scenario A: Indirect Prompt Injection touches honey-token row CUST-CANARY-999 -> Alarm at t+0ms
  └─ Scenario B: Runaway recursive tool loop (>5 calls/sec) trips Denial-of-Wallet detector

[STAGE 3: 3-TIER AGENTIC KILL SWITCH]
  ├─ Tier 1 (t+12ms): Surgical MCP Tool Freeze (Strips mutating tools; read-only diagnostics only)
  ├─ Tier 2 (t+45ms): Agent Identity Quarantine (Revokes Okta ID-JAG + attaches AWS IAM Inline Deny *)
  └─ Tier 3 (t+110ms): Global Fleet Circuit Breaker (Drops Cloudflare Agent Gateway traffic + freezes ERP callbacks)`}
                  </pre>
                </>
              ) : (
                <>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    Value Stream 2 (<code>/workforce-journey</code>) secures the human workforce
                    operator from HR-driven onboarding and SASE edge inspection to continuous
                    post-login threat containment:
                  </p>
                  <pre className="code-block">
                    {`[STAGE 1: WORKFORCE IAM, MOVER SOD & 15M JIT PAM (c2pig/iam-demo)]
  ├─ Joiner: POST /scim/v2/Users provisions birthright Support-Reader role
  ├─ Mover: Departmental transfer triggers Segregation of Duties (SoD) role revocation
  └─ JIT Elevation: 15-minute time-bound privilege grant via pam-api with auto-revocation

[STAGE 2: CLOUDFLARE ONE CASB, SASE & SHADOW AI DLP (c2pig/managed-infrastructure)]
  ├─ Managed Device Posture: Verifies Cloudflare WARP + EDR telemetry before ZTNA access
  ├─ Shadow AI Block: Blocks uploads of confidential M&A forecasts to unsanctioned GenAI hosts
  └─ Inline GenAI Prompt DLP: Redacts/blocks AWS keys (AKIA...) & SSNs at the Cloudflare proxy edge

[STAGE 3: OKTA IDENTITY THREAT PROTECTION (ITP) & UNIVERSAL LOGOUT]
  ├─ Shared Signals Framework (OpenID SSF / CAEP) ingests mid-session device-compliance-change
  └─ Entity Risk surges LOW -> CRITICAL -> Universal Logout revokes Okta, AWS, and SaaS sessions in <2s`}
                  </pre>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <a
                  href="https://github.com/c2pig/0trust.dev/blob/main/docs/EXPERIENCE_BLUEPRINT.md"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                >
                  View Full Specification in EXPERIENCE_BLUEPRINT.md ↗
                </a>
                <button
                  type="button"
                  className="btn btn-emerald btn-sm"
                  onClick={() => {
                    setPreviewStreamId(null);
                    onLaunchExperience();
                  }}
                >
                  Launch Live Value Stream 1 Playground (/agentic-transaction) →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
