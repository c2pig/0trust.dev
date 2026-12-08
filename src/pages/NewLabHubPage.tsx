import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
  Lock,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { WORKBENCH_CATALOG, type WorkbenchId } from '../contracts/workbenchCatalog';
import '../styles/new-platform.css';

interface AuthMeResponse {
  authenticated?: boolean;
  name?: string | null;
  email?: string | null;
}

export const NewLabHubPage: React.FC = () => {
  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [expandedPreview, setExpandedPreview] = useState<Record<WorkbenchId, boolean>>({
    'agentic-ai': false,
    'workforce-identity': false,
    'devsecops-supply-chain': false,
    'sase-data-secops': false,
    'agent-federated-identity': false
  });

  useEffect(() => {
    let cancelled = false;

    async function loadIdentity() {
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (!res.ok) {
          if (!cancelled) setAuthLoaded(true);
          return;
        }
        const data = (await res.json()) as AuthMeResponse;
        if (!cancelled) {
          if (data.authenticated && data.name) {
            setUserName(data.name);
            setUserEmail(data.email ?? null);
          }
          setAuthLoaded(true);
        }
      } catch {
        if (!cancelled) setAuthLoaded(true);
      }
    }

    void loadIdentity();
    return () => {
      cancelled = true;
    };
  }, []);

  const displayIdentity = userName
    ? `${userName} · Security Consultant (You)`
    : 'Security Consultant (You)';

  const togglePreview = (id: WorkbenchId) => {
    setExpandedPreview((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="np-page">
      <header className="np-topbar" role="banner">
        <div className="np-topbar-inner">
          <div className="np-brand">
            <span className="np-brand-mark">0T</span>
            <span>new-lab.0trust.dev</span>
            <span className="np-brand-sub">Protected Security Consultant Hub</span>
          </div>

          <nav className="np-nav-actions" aria-label="Consultant Hub Navigation">
            <a href="https://new.0trust.dev" className="np-nav-link">
              <span>Executive Story</span>
              <ExternalLink size={14} />
            </a>
            <a
              href="https://integrator-7711076.okta.com"
              target="_blank"
              rel="noopener noreferrer"
              className="np-nav-link"
            >
              <span>Okta App Portal</span>
              <ExternalLink size={14} />
            </a>
            <a href="/agentic-ai" className="np-btn-primary">
              <span>Launch Agentic AI Workbench</span>
              <ArrowRight size={15} />
            </a>
          </nav>
        </div>
      </header>

      <main className="np-container">
        {/* Verified Cloudflare Access Identity Header */}
        <section className="np-consultant-header" aria-label="Authenticated Consultant Session">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                fontWeight: 700,
                color: 'var(--surface-header-sec-accent)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '6px'
              }}
            >
              <UserCheck size={15} />
              <span>Cloudflare Access · Okta temp-security-pass (12h)</span>
            </div>
            <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
              {displayIdentity}
            </h1>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {userEmail
                ? `Verified session for ${userEmail}. Launch live Workbenches below or inspect upcoming Workbench architectures.`
                : authLoaded
                  ? 'Authenticated via Cloudflare Access. Launch live Workbenches below or inspect upcoming Workbench architectures.'
                  : 'Verifying Cloudflare Access identity...'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="np-pill np-pill-emerald">
              <ShieldCheck size={14} />
              <span>12h Security Pass Active</span>
            </span>
            <span className="np-pill np-pill-blue">2 Live · 2 Coming Next</span>
          </div>
        </section>

        {/* 4 Workbenches Grid */}
        <section aria-labelledby="consultant-workbenches-title">
          <div className="np-section-head">
            <div>
              <h2 id="consultant-workbenches-title" className="np-section-title">
                Security Consultant Workbenches
              </h2>
              <p className="np-section-sub">
                Each Workbench uses Adaptive Split-View (FinCore Task Screen left ↔ Security Control
                Plane right) with Broken-by-Default Dual Assertions.
              </p>
            </div>
          </div>

          <div className="np-workbench-grid">
            {WORKBENCH_CATALOG.map((wb) => {
              const isLive = wb.status === 'live';
              const isPreviewOpen = expandedPreview[wb.id];

              return (
                <article
                  key={wb.id}
                  className={`np-wb-card ${isLive ? 'is-live' : ''}`}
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
                      className={`np-pill ${isLive ? 'np-pill-emerald' : 'np-pill-amber'}`}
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

                  {isLive ? (
                    <>
                      <ul className="np-wb-list">
                        {wb.dualAssertions.map((assertion) => (
                          <li key={assertion}>{assertion}</li>
                        ))}
                      </ul>
                      <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <a href={wb.routePath} className="np-btn-primary">
                          <span>Launch {wb.shortTitle}</span>
                          <ArrowRight size={15} />
                        </a>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ marginTop: 'auto', paddingTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                        <span className="np-pill np-pill-neutral">
                          <Lock size={12} />
                          <span>Coming Next</span>
                        </span>
                        <button
                          type="button"
                          className="np-btn-secondary"
                          onClick={() => togglePreview(wb.id)}
                          aria-expanded={isPreviewOpen}
                        >
                          <Layers size={14} />
                          <span>Architecture Preview</span>
                          {isPreviewOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      </div>

                      {isPreviewOpen && (
                        <div
                          style={{
                            marginTop: '8px',
                            padding: '14px',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px'
                          }}
                        >
                          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Multi-Cloud Infrastructure Planes
                          </div>
                          <ul className="np-wb-list">
                            {wb.infraPlanes.map((plane) => (
                              <li key={plane}>{plane}</li>
                            ))}
                          </ul>
                          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Planned Dual-Assertion Missions
                          </div>
                          <ul className="np-wb-list">
                            {wb.dualAssertions.map((assertion) => (
                              <li key={assertion}>{assertion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <footer className="np-footer">
          <span>new-lab.0trust.dev · Protected Consultant Hub</span>
          <span>
            Public Executive Story:{' '}
            <a href="https://new.0trust.dev">new.0trust.dev</a>
          </span>
        </footer>
      </main>
    </div>
  );
};
