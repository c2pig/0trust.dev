import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { LabManifest } from '../../contracts/labManifest';
import type { CaseStudyId } from './HomeModals';

export interface LabCatalogSectionProps {
  onLaunchLab: (labId: LabManifest['id']) => void;
  onSelectCaseStudy: (id: CaseStudyId) => void;
}

interface CatalogCardItem {
  id: LabManifest['id'];
  domainLabel: string;
  title: string;
  description: string;
  caseStudyId?: CaseStudyId;
}

const CATALOG_ROWS: [CatalogCardItem, CatalogCardItem][] = [
  [
    {
      id: 'workforce-journey',
      domainLabel: 'Workforce Identity',
      title: 'Workforce Identity Lifecycle & 15m JIT',
      description:
        'Test SCIM 2.0 Joiner/SoD rules, mint a 15-minute JIT token, and prove instant Universal Logout (CAEP) revocation.',
      caseStudyId: 'workforce'
    },
    {
      id: 'secops-resilience',
      domainLabel: 'AI SecOps & Kill Switch',
      title: 'AI Supply Chain & Runtime Kill Switch',
      description:
        'Enforce CycloneDX AI-BOM prompt/model hash pinning, detect CUST-CANARY-999 exfiltration, and execute a 3-Tier Agentic Kill Switch with CISO dual-custody.',
      caseStudyId: 'supply-chain'
    }
  ],
  [
    {
      id: 'devsecops-gatekeeper',
      domainLabel: 'DevSecOps & Supply Chain',
      title: 'DevSecOps & Supply-Chain Gatekeeper',
      description:
        'Diagnose poisoned pull requests across Syft SBOM, Gitleaks, Checkov, and unpinned GitHub Actions, then patch OPA/Rego policies for keyless Cosign OIDC attestation.'
    },
    {
      id: 'sase-tunnel',
      domainLabel: 'Zero-Trust SASE',
      title: 'Zero-Trust SASE & Browser-to-Origin Tunnel',
      description:
        'Enforce Cloudflare Access device posture, outbound-only cloudflared tunnels with zero public ingress, and Gateway DNS Shadow-AI egress filtering.'
    }
  ],
  [
    {
      id: 'secops-soar',
      domainLabel: 'SecOps & SOAR',
      title: 'Live SecOps Detection & Automated SOAR',
      description:
        'Inject live attack telemetry, match Sigma detection rules in real time, and execute automated SOAR containment (CAEP Universal Logout, WAF block, Kill Switch).'
    },
    {
      id: 'grc-compliance',
      domainLabel: 'GRC & Continuous Compliance',
      title: 'Continuous Compliance & BNM RMiT / ISO 27001 Mapper',
      description:
        'Inject live multi-cloud configuration drift, observe cross-framework impact across BNM RMiT, ISO/IEC 27001:2022, and NIST CSF 2.0, and enforce fail-closed verification.'
    }
  ],
  [
    {
      id: 'data-byok',
      domainLabel: 'Data & Cryptography',
      title: 'Data Classification, Masking & BYOK Crypto-Shredding',
      description:
        'Tokenize PII/PCI at the edge, encrypt with real browser WebCrypto envelope keys, and prove irreversible tenant key revocation.'
    },
    {
      id: 'resilience-tabletop',
      domainLabel: 'Cyber Resilience',
      title: 'Chaos & Cyber Resilience Tabletop Simulator',
      description:
        'Simulate ransomware and primary IdP outages with immutable R2 Object Lock, 2-of-2 break-glass quorum, and live RTO/RPO scoring.'
    }
  ]
];

export const LabCatalogSection: React.FC<LabCatalogSectionProps> = ({
  onLaunchLab,
  onSelectCaseStudy
}) => {
  return (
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
          onClick={() => onLaunchLab('agentic-transaction')}
          style={{ padding: '13px 22px', fontSize: '13.5px', flexShrink: 0 }}
        >
          <span>Launch Lab Playground</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </article>

      {/* Remaining 8 Live Interactive Labs in 2-Column Grid */}
      {CATALOG_ROWS.map((row, rowIndex) => (
        <div
          key={row[0].id}
          className="grid-2"
          style={rowIndex > 0 ? { marginTop: '16px' } : undefined}
        >
          {row.map((item) => (
            <article
              key={item.id}
              className="surface-card"
              style={{ borderColor: 'var(--accent-emerald-border)' }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '12px'
                  }}
                >
                  <span className="badge badge-emerald">LIVE INTERACTIVE LAB</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    {item.domainLabel}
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
                  {item.title}
                </h3>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                    marginBottom: '16px'
                  }}
                >
                  {item.description}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => onLaunchLab(item.id)}
                  style={{ padding: '8px 14px', fontSize: '12.5px' }}
                >
                  <span>Launch Lab Playground</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
                {item.caseStudyId && (
                  <button
                    type="button"
                    onClick={() => onSelectCaseStudy(item.caseStudyId!)}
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
                )}
              </div>
            </article>
          ))}
        </div>
      ))}
    </section>
  );
};
