import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import {
  FINCORE_DOMAINS,
  WORKBENCH_CATALOG,
  type WorkbenchId
} from '../contracts/workbenchCatalog';
import '../styles/new-platform.css';

const CONSULTANT_HUB_URL = 'https://new-lab.0trust.dev/';

export const NewHomePage: React.FC = () => {
  const [workbenchFilter, setWorkbenchFilter] = useState<'all' | WorkbenchId>('all');
  const [selectedDomainId, setSelectedDomainId] = useState<string>(FINCORE_DOMAINS[0].id);
  const [activeHopIndex, setActiveHopIndex] = useState<number>(0);

  const filteredDomains = useMemo(() => {
    if (workbenchFilter === 'all') return FINCORE_DOMAINS;
    return FINCORE_DOMAINS.filter((d) => d.workbenchId === workbenchFilter);
  }, [workbenchFilter]);

  const selectedDomain = useMemo(() => {
    return (
      filteredDomains.find((d) => d.id === selectedDomainId) ??
      filteredDomains[0] ??
      FINCORE_DOMAINS[0]
    );
  }, [filteredDomains, selectedDomainId]);

  const selectedWorkbench = useMemo(
    () => WORKBENCH_CATALOG.find((w) => w.id === selectedDomain.workbenchId)!,
    [selectedDomain]
  );

  const activeHop =
    selectedDomain.architectureFlow[activeHopIndex] ?? selectedDomain.architectureFlow[0];

  const handleSelectFilter = (filter: 'all' | WorkbenchId) => {
    setWorkbenchFilter(filter);
    const nextList =
      filter === 'all'
        ? FINCORE_DOMAINS
        : FINCORE_DOMAINS.filter((d) => d.workbenchId === filter);
    if (nextList.length > 0 && !nextList.some((d) => d.id === selectedDomainId)) {
      setSelectedDomainId(nextList[0].id);
      setActiveHopIndex(0);
    }
  };

  const handleSelectDomain = (domainId: string) => {
    setSelectedDomainId(domainId);
    setActiveHopIndex(0);
  };

  return (
    <div className="np-page">
      <header className="np-topbar" role="banner">
        <div className="np-topbar-inner">
          <div className="np-brand">
            <span className="np-brand-mark">0T</span>
            <span>0trust.dev</span>
            <span className="np-brand-sub">FinCore Bank · Executive Architecture Story</span>
          </div>

          <nav className="np-nav-actions" aria-label="Executive Navigation">
            <a href="#domain-explorer" className="np-nav-link">
              9-Domain Explorer
            </a>
            <a href="#workbenches" className="np-nav-link">
              4 Workbenches
            </a>
            <a
              href="https://github.com/c2pig/0trust.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="np-nav-link"
            >
              <span>GitHub</span>
              <ExternalLink size={14} />
            </a>
            <a href={CONSULTANT_HUB_URL} className="np-btn-primary">
              <span>Onboard as 12-Hour Security Consultant</span>
              <ArrowRight size={15} />
            </a>
          </nav>
        </div>
      </header>

      <main className="np-container">
        {/* Executive Hero */}
        <section className="np-hero" aria-labelledby="new-hero-title">
          <div>
            <div className="np-eyebrow">
              <ShieldCheck size={14} />
              <span>FinCore Bank · Zero Login Executive Briefing (3–5 Min Scan)</span>
            </div>
            <h1 id="new-hero-title" className="np-hero-title">
              9 Enterprise Security Domains. 4 Live Zero Trust Workbenches.
            </h1>
            <p className="np-hero-lead">
              Built for CISOs, security architects, and engineering leaders. Explore how FinCore Bank
              enforces cryptographic identity, MCP AI guardrails, supply-chain attestation, SASE,
              and automated SOAR containment — starting <strong>Broken-by-Default</strong> and
              proving both <strong>Deny Bad</strong> and <strong>Allow Good</strong> against real
              cloud infrastructure.
            </p>

            <div className="np-hero-actions">
              <a href={CONSULTANT_HUB_URL} className="np-btn-primary">
                <KeyRound size={16} />
                <span>Onboard as 12-Hour Security Consultant</span>
                <ArrowRight size={15} />
              </a>
              <a href="#domain-explorer" className="np-btn-secondary">
                <Layers size={16} />
                <span>Explore 9-Domain Architecture</span>
              </a>
            </div>

            <div className="np-hero-meta">
              <span>Zero Login Required Here</span>
              <span>·</span>
              <span>12h Ephemeral Pass via Entra OTP → Okta</span>
              <span>·</span>
              <span>&lt; $10/mo Scale-to-Zero Multi-Cloud</span>
            </div>
          </div>

          <aside className="np-hero-stats" aria-label="Platform Proof Metrics">
            <div className="np-hero-stats-title">FinCore Production Security Posture</div>
            <div className="np-stat-grid">
              <div className="np-stat-box">
                <div className="np-stat-val">9 → 4</div>
                <div className="np-stat-label">Domains Consolidated into Workbenches</div>
              </div>
              <div className="np-stat-box">
                <div className="np-stat-val">Dual Proof</div>
                <div className="np-stat-label">Deny Bad + Allow Good Continuity</div>
              </div>
              <div className="np-stat-box">
                <div className="np-stat-val">Cloud KMS</div>
                <div className="np-stat-label">ECDSA P-256 OBO, CAEP &amp; Cosign</div>
              </div>
              <div className="np-stat-box">
                <div className="np-stat-val">&lt; $10/mo</div>
                <div className="np-stat-label">Cloud Run + Vertex AI + R2 + DLP</div>
              </div>
            </div>
          </aside>
        </section>

        {/* Interactive 9-Domain Explorer */}
        <section id="domain-explorer" aria-labelledby="explorer-heading">
          <div className="np-section-head">
            <div>
              <h2 id="explorer-heading" className="np-section-title">
                FinCore Bank 9-Domain Interactive Architecture Explorer
              </h2>
              <p className="np-section-sub">
                Select any of the 9 security domains to inspect its clickable 4-hop architecture
                flow and real cryptographic/HTTP enforcement proofs.
              </p>
            </div>
            <span className="np-pill np-pill-blue">
              {filteredDomains.length} of 9 Domains Shown
            </span>
          </div>

          <div className="np-filter-bar" role="tablist" aria-label="Filter Domains by Workbench">
            <button
              type="button"
              role="tab"
              aria-selected={workbenchFilter === 'all'}
              className={`np-filter-btn ${workbenchFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => handleSelectFilter('all')}
            >
              All 9 Domains
            </button>
            {WORKBENCH_CATALOG.map((wb) => (
              <button
                key={wb.id}
                type="button"
                role="tab"
                aria-selected={workbenchFilter === wb.id}
                className={`np-filter-btn ${workbenchFilter === wb.id ? 'is-active' : ''}`}
                onClick={() => handleSelectFilter(wb.id)}
              >
                W{wb.number} · {wb.shortTitle}
              </button>
            ))}
          </div>

          <div className="np-explorer-grid">
            <div className="np-domain-list" role="listbox" aria-label="FinCore Security Domains">
              {filteredDomains.map((domain) => {
                const wb = WORKBENCH_CATALOG.find((w) => w.id === domain.workbenchId)!;
                const isSelected = domain.id === selectedDomain.id;
                return (
                  <button
                    key={domain.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`np-domain-item ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelectDomain(domain.id)}
                  >
                    <div className="np-domain-item-top">
                      <span>DOMAIN 0{domain.number}</span>
                      <span
                        className={`np-pill ${
                          wb.status === 'live' ? 'np-pill-emerald' : 'np-pill-amber'
                        }`}
                      >
                        {wb.status === 'live' ? 'W1 · Live' : `W${wb.number} · Next`}
                      </span>
                    </div>
                    <div className="np-domain-item-title">{domain.title}</div>
                  </button>
                );
              })}
            </div>

            <article className="np-detail-card" aria-live="polite">
              <div className="np-split-headers">
                <div className="np-pane-header-ops">
                  <div className="np-pane-eyebrow">FinCore Operator / Threat Surface</div>
                  <div className="np-pane-title">{selectedDomain.persona}</div>
                </div>
                <div className="np-pane-header-sec">
                  <div className="np-pane-eyebrow">
                    Security Control Plane · Workbench {selectedWorkbench.number}
                  </div>
                  <div className="np-pane-title">{selectedDomain.controlPlane}</div>
                </div>
              </div>

              <div className="np-detail-body">
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginBottom: '8px'
                    }}
                  >
                    <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>
                      Domain 0{selectedDomain.number}: {selectedDomain.title}
                    </h3>
                    <span
                      className={`np-pill ${
                        selectedWorkbench.status === 'live' ? 'np-pill-emerald' : 'np-pill-amber'
                      }`}
                    >
                      {selectedWorkbench.title} · {selectedWorkbench.statusLabel}
                    </span>
                  </div>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                    <strong>Threat Vector:</strong> {selectedDomain.threatVector}
                  </p>
                  <p
                    style={{
                      fontSize: 'var(--text-xs)',
                      color: 'var(--text-muted)',
                      marginTop: '4px'
                    }}
                  >
                    <strong>Broken-by-Default Starting State:</strong>{' '}
                    {selectedDomain.brokenByDefault}
                  </p>
                </div>

                {/* Clickable 4-Hop Architecture Flow */}
                <div>
                  <div
                    style={{
                      fontSize: 'var(--text-xs)',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--text-muted)',
                      marginBottom: '8px'
                    }}
                  >
                    Clickable Enforcement Flow (Select any hop to inspect)
                  </div>
                  <div className="np-flow-grid">
                    {selectedDomain.architectureFlow.map((hop, idx) => (
                      <button
                        key={hop.id}
                        type="button"
                        className={`np-flow-hop ${idx === activeHopIndex ? 'is-active' : ''}`}
                        onClick={() => setActiveHopIndex(idx)}
                      >
                        <span className="np-flow-hop-label">{hop.label}</span>
                        <span className="np-flow-hop-comp">{hop.component}</span>
                      </button>
                    ))}
                  </div>
                  <div className="np-flow-detail" style={{ marginTop: '10px' }}>
                    <strong>{activeHop.component}:</strong> {activeHop.detail}
                  </div>
                </div>

                {/* Dual-Assertion Cryptographic & Enforcement Proofs */}
                <div className="np-proof-grid">
                  <div className="np-proof-card">
                    <div className="np-proof-head">
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 700
                        }}
                      >
                        <ShieldAlert size={14} color="var(--accent-crimson)" />
                        Security Assertion (Deny Bad)
                      </span>
                      <span className="np-pill np-pill-crimson">{selectedDomain.denyProof.code}</span>
                    </div>
                    <pre className="np-code-block">{selectedDomain.denyProof.snippet}</pre>
                  </div>

                  <div className="np-proof-card">
                    <div className="np-proof-head">
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 700
                        }}
                      >
                        <CheckCircle2 size={14} color="var(--accent-emerald)" />
                        Continuity Assertion (Allow Good)
                      </span>
                      <span className="np-pill np-pill-emerald">
                        {selectedDomain.allowProof.code}
                      </span>
                    </div>
                    <pre className="np-code-block">{selectedDomain.allowProof.snippet}</pre>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* 4 Consolidated Workbenches */}
        <section id="workbenches" aria-labelledby="workbenches-heading">
          <div className="np-section-head">
            <div>
              <h2 id="workbenches-heading" className="np-section-title">
                4 Consolidated Zero Trust Workbenches
              </h2>
              <p className="np-section-sub">
                Every Workbench runs an Adaptive Split-View console on{' '}
                <code>new-lab.0trust.dev</code> behind Cloudflare Access + Okta{' '}
                <code>temp-security-pass</code>.
              </p>
            </div>
          </div>

          <div className="np-workbench-grid">
            {WORKBENCH_CATALOG.map((wb) => (
              <div
                key={wb.id}
                className={`np-wb-card ${wb.status === 'live' ? 'is-live' : ''}`}
              >
                <div className="np-wb-head">
                  <div>
                    <div className="np-wb-title">
                      Workbench {wb.number} · {wb.title}
                    </div>
                    <div className="np-wb-route">
                      new-lab.0trust.dev{wb.routePath} · {wb.controlPlaneClone}
                    </div>
                  </div>
                  <span
                    className={`np-pill ${
                      wb.status === 'live' ? 'np-pill-emerald' : 'np-pill-amber'
                    }`}
                  >
                    {wb.statusLabel}
                  </span>
                </div>

                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {wb.narrative}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {wb.consolidates.map((item) => (
                    <span key={item} className="np-pill np-pill-neutral">
                      {item}
                    </span>
                  ))}
                </div>

                <ul className="np-wb-list">
                  {wb.infraPlanes.map((plane) => (
                    <li key={plane}>{plane}</li>
                  ))}
                </ul>

                <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                  {wb.status === 'live' ? (
                    <a
                      href={`https://new-lab.0trust.dev${wb.routePath}`}
                      className="np-btn-primary"
                    >
                      <span>Launch {wb.shortTitle}</span>
                      <ArrowRight size={15} />
                    </a>
                  ) : (
                    <span className="np-pill np-pill-neutral">
                      <Lock size={12} />
                      <span>Scheduled in Phase 2B / Phase 3</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 12-Hour Consultant Onboarding CTA */}
        <section className="np-onboard-banner" aria-label="12-Hour Security Consultant Onboarding">
          <div style={{ maxWidth: '700px' }}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--code-cyan)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '6px'
              }}
            >
              Zero Standing Privilege · Real OIDC + Cloudflare Access Onboarding
            </div>
            <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: '#ffffff' }}>
              Ready to test live attacks &amp; policy enforcement?
            </h2>
            <p
              style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--text-code-muted)',
                marginTop: '8px'
              }}
            >
              Your temporary consultant identity is provisioned via Entra External ID Email OTP,
              federated into Okta <code>temp-security-pass</code>, and automatically deprovisioned
              across Entra, Okta, and Cloudflare Access after 12 hours.
            </p>
            <div className="np-onboard-steps">
              <span className="np-onboard-step">1. Entra External ID OTP</span>
              <span className="np-onboard-step">2. Okta temp-security-pass (12h)</span>
              <span className="np-onboard-step">3. new-lab.0trust.dev/ Hub</span>
            </div>
          </div>

          <a href={CONSULTANT_HUB_URL} className="np-btn-primary">
            <KeyRound size={16} />
            <span>Onboard as 12-Hour Security Consultant</span>
            <ArrowRight size={15} />
          </a>
        </section>

        <footer className="np-footer">
          <span>0trust.dev · Parallel Executive Entry (new.0trust.dev)</span>
          <span>
            Legacy portfolio remains untouched at{' '}
            <a href="https://0trust.dev">0trust.dev</a> &amp;{' '}
            <a href="https://lab.0trust.dev">lab.0trust.dev</a>
          </span>
        </footer>
      </main>
    </div>
  );
};
