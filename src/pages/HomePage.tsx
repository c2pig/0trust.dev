import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';

export interface HomePageProps {
  onLaunchExperience: () => void;
  onLaunchWorkforceLab: () => void;
  onLaunchDataByokLab: () => void;
  onLaunchResilienceLab: () => void;
  onLaunchSecopsResilienceLab: () => void;
  onLaunchDevsecopsGatekeeperLab: () => void;
  onLaunchSaseTunnelLab: () => void;
  onLaunchSecopsSoarLab: () => void;
  onLaunchGrcComplianceLab: () => void;
}

type CaseStudyId = 'workforce' | 'supply-chain';

interface CaseStudyDetail {
  id: CaseStudyId;
  title: string;
  badge: string;
  problem: string;
  outcome: string;
  controls: { title: string; description: string }[];
}

const CASE_STUDIES: Record<CaseStudyId, CaseStudyDetail> = {
  workforce: {
    id: 'workforce',
    title: 'Workforce & Shadow AI Protection',
    badge: 'CASE STUDY',
    problem:
      'Employees adopt unapproved AI tools with company data, while manual onboarding and offboarding leave lingering permissions open.',
    outcome:
      'New hires get least-privilege access in seconds, unapproved AI uploads are blocked at the network edge, and departing or compromised users are logged out everywhere instantly.',
    controls: [
      {
        title: '1. Automated Onboarding & Temporary Elevation',
        description:
          'User accounts provision automatically from HR records, and sensitive admin access expires automatically after 15 minutes.'
      },
      {
        title: '2. Edge Shadow AI & Data Loss Blocking',
        description:
          'Network gateway policies block unapproved AI apps and inspect uploads in real time so proprietary files never leave the company.'
      },
      {
        title: '3. Instant Universal Logout',
        description:
          'If a risky login or device threat is detected, active sessions across all cloud apps are revoked in seconds.'
      }
    ]
  },
  'supply-chain': {
    id: 'supply-chain',
    title: 'AI Supply Chain & Emergency Kill Switch',
    badge: 'CASE STUDY',
    problem:
      'AI prompts, agent code, and third-party tools can be tampered with before deployment—or hijacked at runtime by malicious instructions hidden in documents.',
    outcome:
      'Only cryptographically verified AI artifacts reach production, hidden prompt-injection attacks are caught by tripwires, and rogue agents can be frozen in milliseconds.',
    controls: [
      {
        title: '1. Verified AI Artifacts Before Release',
        description:
          'Every model, prompt template, and tool package is digitally signed and inventoried before deployment.'
      },
      {
        title: '2. Prompt-Injection Tripwires',
        description:
          'Canary traps detect when an external document tries to trick an AI agent into exfiltrating data or running unauthorized commands.'
      },
      {
        title: '3. 3-Tier Emergency Kill Switch',
        description:
          'Security teams can pause a single AI workflow, revoke an agent’s cloud credentials, or isolate an entire agent fleet in milliseconds.'
      }
    ]
  }
};

export const HomePage: React.FC<HomePageProps> = ({
  onLaunchExperience,
  onLaunchWorkforceLab,
  onLaunchDataByokLab,
  onLaunchResilienceLab,
  onLaunchSecopsResilienceLab,
  onLaunchDevsecopsGatekeeperLab,
  onLaunchSaseTunnelLab,
  onLaunchSecopsSoarLab,
  onLaunchGrcComplianceLab
}) => {
  const [activeCaseStudy, setActiveCaseStudy] = useState<CaseStudyId | null>(null);
  const [isContactOpen, setIsContactOpen] = useState(false);

  const scrollToOutcomes = () => {
    document.getElementById('business-outcomes')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="page-container">
      {/* Executive Hero Section */}
      <section className="hero-card" aria-labelledby="hero-heading">
        <div>
          <div className="hero-eyebrow">AI SECURITY ARCHITECTURE &amp; INTERACTIVE LAB</div>
          <h1 id="hero-heading" className="hero-title">
            Safe AI Agents for Enterprise Business
          </h1>
          <p className="hero-lead">
            AI agents need access to company systems to be useful—but without guardrails, one error
            can leak customer data or trigger unauthorized spending. Explore how Zero Trust controls
            protect every step of an enterprise AI workflow.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-emerald"
              onClick={onLaunchExperience}
              style={{ padding: '11px 20px', fontSize: '14px' }}
            >
              <span>Try Live Interactive Lab</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn"
              onClick={scrollToOutcomes}
              style={{ padding: '11px 18px', fontSize: '13.5px', backgroundColor: '#f8fafc' }}
            >
              See Business Outcomes
            </button>
          </div>
        </div>

        {/* Right Side: Simple 3-Step Visual Story */}
        <div className="hero-tour-box">
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
            How Every AI Action Is Protected
          </div>

          <div className="tour-step">
            <span
              className="tour-step-num"
              style={{ backgroundColor: '#dbeafe', color: '#1d4ed8' }}
            >
              1
            </span>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Verify Who Is Asking
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                AI gets a temporary pass—never the user&apos;s password
              </div>
            </div>
          </div>

          <div className="tour-step">
            <span
              className="tour-step-num"
              style={{ backgroundColor: '#fef3c7', color: '#b45309' }}
            >
              2
            </span>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Enforce Company Rules
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Sensitive data is masked &amp; risky actions are flagged
              </div>
            </div>
          </div>

          <div className="tour-step">
            <span
              className="tour-step-num"
              style={{ backgroundColor: '#d1fae5', color: '#047857' }}
            >
              3
            </span>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Require Human Approval
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                AI recommends actions; a human manager signs off
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: 3 End-to-End Security Value Streams */}
      <section style={{ marginBottom: '40px' }} aria-labelledby="value-streams-heading">
        <div className="section-header">
          <h2 id="value-streams-heading" className="section-title">
            Interactive Zero Trust Security Labs
          </h2>
          <p className="section-subtitle">
            Understand the business purpose and security outcome of each solution, or launch a
            hands-on lab.
          </p>
        </div>

        {/* Featured Live Value Stream Spotlight */}
        <article className="surface-card-featured">
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                Agentic AI &amp; ERP
              </span>
            </div>

            <h3
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '6px'
              }}
            >
              Controlled AI Financial &amp; Business Actions
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Let AI assistants help review high-value customer orders while ensuring they never
              bypass spending limits or human approval.
            </p>

            <div className="stage-chip-row">
              <span className="stage-chip">1. Scoped Access (No Shared Passwords)</span>
              <span style={{ color: '#94a3b8' }} aria-hidden="true">→</span>
              <span className="stage-chip">2. Data Guardrails (Block Secret Leaks)</span>
              <span style={{ color: '#94a3b8' }} aria-hidden="true">→</span>
              <span className="stage-chip">3. Human Sign-Off (Approval Gate)</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-dark"
            onClick={onLaunchExperience}
            style={{ padding: '13px 22px', fontSize: '13.5px', flexShrink: 0 }}
          >
            <span>Launch Lab Playground</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </article>

        {/* Value Stream 2 & 3 (Clean Side-by-Side Business Outcome Cards) */}
        <div className="grid-2">
          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Workforce Identity
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Workforce Identity Lifecycle &amp; 15m JIT
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Test SCIM 2.0 Joiner/SoD rules, mint a 15-minute JIT token, and prove instant
                Universal Logout (CAEP) revocation.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchWorkforceLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveCaseStudy('workforce')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#0284c7',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit'
                }}
              >
                Case Study →
              </button>
            </div>
          </article>

          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  AI SecOps &amp; Kill Switch
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                AI Supply Chain &amp; Runtime Kill Switch
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Enforce CycloneDX AI-BOM prompt/model hash pinning, detect CUST-CANARY-999
                exfiltration, and execute a 3-Tier Agentic Kill Switch with CISO dual-custody.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchSecopsResilienceLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveCaseStudy('supply-chain')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#0284c7',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit'
                }}
              >
                Case Study →
              </button>
            </div>
          </article>
        </div>

        {/* DevSecOps, Zero-Trust SASE, SecOps SOAR & GRC Interactive Labs */}
        <div className="grid-2" style={{ marginTop: '16px' }}>
          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  DevSecOps &amp; Supply Chain
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                DevSecOps &amp; Supply-Chain Gatekeeper
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Diagnose poisoned pull requests across Syft SBOM, Gitleaks, Checkov, and unpinned
                GitHub Actions, then patch OPA/Rego policies for keyless Cosign OIDC attestation.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchDevsecopsGatekeeperLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </article>

          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Zero-Trust SASE
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Zero-Trust SASE &amp; Browser-to-Origin Tunnel
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Enforce Cloudflare Access device posture, outbound-only cloudflared tunnels with
                zero public ingress, and Gateway DNS Shadow-AI egress filtering.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchSaseTunnelLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>

        <div className="grid-2" style={{ marginTop: '16px' }}>
          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  SecOps &amp; SOAR
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Live SecOps Detection &amp; Automated SOAR
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Inject live attack telemetry, match Sigma detection rules in real time, and execute
                automated SOAR containment (CAEP Universal Logout, WAF block, Kill Switch).
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchSecopsSoarLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </article>

          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  GRC &amp; Continuous Compliance
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Continuous Compliance &amp; BNM RMiT / ISO 27001 Mapper
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Inject live multi-cloud configuration drift, observe cross-framework impact across
                BNM RMiT, ISO/IEC 27001:2022, and NIST CSF 2.0, and enforce fail-closed verification.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchGrcComplianceLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>

        {/* Data Protection & Cyber Resilience Interactive Labs */}
        <div className="grid-2" style={{ marginTop: '16px' }}>
          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Data &amp; Cryptography
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Data Classification, Masking &amp; BYOK Crypto-Shredding
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Tokenize PII/PCI at the edge, encrypt with real browser WebCrypto envelope keys, and
                prove irreversible tenant key revocation.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchDataByokLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </article>

          <article className="surface-card" style={{ borderColor: 'var(--accent-emerald-border)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Cyber Resilience
                </span>
              </div>
              <h3
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Chaos &amp; Cyber Resilience Tabletop Simulator
              </h3>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '16px'
                }}
              >
                Simulate ransomware and primary IdP outages with immutable R2 Object Lock, 2-of-2
                break-glass quorum, and live RTO/RPO scoring.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-dark"
                onClick={onLaunchResilienceLab}
                style={{ padding: '8px 14px', fontSize: '12.5px' }}
              >
                <span>Launch Lab Playground</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Section 2: Business Outcomes & Risk Reduction */}
      <section id="business-outcomes" aria-labelledby="outcomes-heading">
        <div className="section-header">
          <h2 id="outcomes-heading" className="section-title">
            Business Outcomes &amp; Risk Reduction
          </h2>
        </div>

        <div className="grid-3">
          <article className="surface-card">
            <div>
              <span className="badge badge-emerald" style={{ marginBottom: '12px' }}>
                FINANCIAL GOVERNANCE
              </span>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Prevent Unauthorized AI Spend
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                AI agents analyze and advise, but cannot release funds or orders without human
                sign-off.
              </p>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-emerald)' }}>
              Outcome: 100% human approval on high-value actions
            </div>
          </article>

          <article className="surface-card">
            <div>
              <span className="badge badge-blue" style={{ marginBottom: '12px' }}>
                DATA &amp; SECRET PROTECTION
              </span>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Eliminate Credential Leakage
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                Employee passwords &amp; API keys never reach AI models; sensitive data is masked in
                real time.
              </p>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-primary)' }}>
              Outcome: Zero raw secrets exposed to AI
            </div>
          </article>

          <article className="surface-card">
            <div>
              <span className="badge badge-amber" style={{ marginBottom: '12px' }}>
                COMPLIANCE &amp; AUDIT
              </span>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Audit-Ready Traceability
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                Every user request, policy check, and human approval is linked in one
                tamper-evident trail.
              </p>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#b45309' }}>
              Outcome: Ready for SOC2 &amp; ISO audits
            </div>
          </article>
        </div>
      </section>

      {/* Footer: Hiring & Business Partnership Callout */}
      <section className="cta-banner" aria-label="Leadership and Partnership">
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', marginBottom: '4px' }}>
            Looking for AI Security Architecture Leadership or Advisory Partnership?
          </h2>
          <p style={{ fontSize: '13px', color: '#94a3b8' }}>
            Available for Principal Security Architect roles, Zero Trust AI consulting, and
            enterprise PoC partnerships.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-emerald"
          onClick={() => setIsContactOpen(true)}
          style={{ padding: '10px 20px', fontSize: '13.5px', flexShrink: 0 }}
        >
          Get in Touch / Connect
        </button>
      </section>

      {/* Clean Light-Mode Case Study Modal */}
      {activeCaseStudy && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          onClick={() => setActiveCaseStudy(null)}
        >
          <div className="modal-window" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="badge" style={{ marginBottom: '6px' }}>
                  {CASE_STUDIES[activeCaseStudy].badge}
                </span>
                <h2
                  id="case-study-title"
                  style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}
                >
                  {CASE_STUDIES[activeCaseStudy].title}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setActiveCaseStudy(null)}
                aria-label="Close modal"
              >
                <X size={15} />
              </button>
            </div>

            <div className="modal-body">
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-crimson-dim)',
                  border: '1px solid var(--accent-crimson-border)'
                }}
              >
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--accent-crimson-ink)',
                    marginBottom: '4px'
                  }}
                >
                  BUSINESS RISK
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                  {CASE_STUDIES[activeCaseStudy].problem}
                </p>
              </div>

              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-emerald-dim)',
                  border: '1px solid var(--accent-emerald-border)'
                }}
              >
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--accent-emerald-ink)',
                    marginBottom: '4px'
                  }}
                >
                  SECURITY OUTCOME
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                  {CASE_STUDIES[activeCaseStudy].outcome}
                </p>
              </div>

              <div>
                <h3
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    marginBottom: '10px'
                  }}
                >
                  Key Security Controls
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {CASE_STUDIES[activeCaseStudy].controls.map((ctrl) => (
                    <div
                      key={ctrl.title}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start'
                      }}
                    >
                      <CheckCircle2
                        size={16}
                        color="#059669"
                        style={{ flexShrink: 0, marginTop: '2px' }}
                      />
                      <div>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            marginBottom: '2px'
                          }}
                        >
                          {ctrl.title}
                        </div>
                        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                          {ctrl.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setActiveCaseStudy(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-emerald"
                  onClick={() => {
                    setActiveCaseStudy(null);
                    onLaunchExperience();
                  }}
                >
                  Try Live Lab →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Light-Mode Connect / Partnership Modal */}
      {isContactOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-title"
          onClick={() => setIsContactOpen(false)}
        >
          <div className="modal-window" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShieldCheck size={20} color="#059669" />
                <h2
                  id="connect-title"
                  style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}
                >
                  Connect &amp; Advisory Inquiries
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setIsContactOpen(false)}
                aria-label="Close modal"
              >
                <X size={15} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Interested in discussing Principal Security Architecture roles, Zero Trust AI
                advisory, or enterprise proof-of-concept partnerships?
              </p>

              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <Lock size={15} color="#2563eb" />
                  <span style={{ fontWeight: 600 }}>GitHub:</span>
                  <a
                    href="https://github.com/c2pig"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    github.com/c2pig ↗
                  </a>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <ShieldCheck size={15} color="#059669" />
                  <span style={{ fontWeight: 600 }}>Live Portfolio:</span>
                  <span>https://0trust.dev</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => setIsContactOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
