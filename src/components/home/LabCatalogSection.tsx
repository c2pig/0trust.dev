import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LIVE_LAB_MANIFESTS, isLabPublic, type LabManifest } from '../../contracts/labManifest';
import type { CaseStudyId } from './HomeModals';

export interface LabCatalogSectionProps {
  onLaunchLab: (labId: LabManifest['id']) => void;
  onSelectCaseStudy: (id: CaseStudyId) => void;
}

interface LabSyllabusEntry {
  num: string;
  id: LabManifest['id'];
  rolePlayDescription: string;
  caseStudyId?: CaseStudyId;
}

interface LearningTrack {
  id: string;
  index: string;
  shortLabel: string;
  title: string;
  summary: string;
  labs: LabSyllabusEntry[];
}

const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'track-identity-ai',
    index: 'Track 01',
    shortLabel: '01 Identity & Agentic AI',
    title: 'Identity & Agentic AI',
    summary:
      'Scoping human and autonomous agent privileges with short-lived credentials, policy guardrails, and instant revocation.',
    labs: [
      {
        num: '01',
        id: 'workforce-journey',
        rolePlayDescription:
          'In this lab, you switch between Finance Ops, a Manager, and SecOps—requesting a 15-minute JIT privilege, enforcing Separation of Duties, and triggering instant Universal Logout (CAEP).',
        caseStudyId: 'workforce'
      },
      {
        num: '02',
        id: 'agentic-transaction',
        rolePlayDescription:
          'In this lab, you step into Sales Ops, AI Security, and Finance Manager roles—delegating scoped OBO tokens to an AI copilot, inspecting MCP guardrails, and signing off high-value orders.'
      }
    ]
  },
  {
    id: 'track-build-network',
    index: 'Track 02',
    shortLabel: '02 Build & Network',
    title: 'Build & Network Defense',
    summary:
      'Enforcing cryptographic provenance in CI/CD pipelines and removing public ingress at the network edge.',
    labs: [
      {
        num: '03',
        id: 'devsecops-gatekeeper',
        rolePlayDescription:
          'In this lab, you play both the Release Engineer and AppSec Gatekeeper—triaging poisoned pull requests across Syft SBOM, Gitleaks, and Checkov, then patching OPA/Rego rules for Cosign attestation.'
      },
      {
        num: '04',
        id: 'sase-tunnel',
        rolePlayDescription:
          'In this lab, you alternate between a Remote Employee and Network Security—testing Cloudflare Access device posture, outbound-only cloudflared tunnels, and Gateway DNS Shadow-AI filtering.'
      }
    ]
  },
  {
    id: 'track-detection-resilience',
    index: 'Track 03',
    shortLabel: '03 Detection & Resilience',
    title: 'Detection, Response & Resilience',
    summary:
      'Detecting runtime compromise, automating containment playbooks, and rehearsing recovery under outage.',
    labs: [
      {
        num: '05',
        id: 'secops-resilience',
        rolePlayDescription:
          'In this lab, you operate as MLSecOps, SOC Lead, and CISO—verifying CycloneDX AI-BOM hashes, catching canary exfiltration, and co-signing a 3-tier Agentic Kill Switch.',
        caseStudyId: 'supply-chain'
      },
      {
        num: '06',
        id: 'secops-soar',
        rolePlayDescription:
          'In this lab, you play both a Compromised User and a Tier-2 SOC Analyst—injecting live attack telemetry, matching Sigma rules in real time, and running automated SOAR containment.'
      },
      {
        num: '07',
        id: 'resilience-tabletop',
        rolePlayDescription:
          'In this lab, you lead recovery as an SRE and CISO co-signer—navigating ransomware and IdP outages with immutable R2 Object Lock, 2-of-2 break-glass quorum, and live RTO/RPO scoring.'
      }
    ]
  },
  {
    id: 'track-data-compliance',
    index: 'Track 04',
    shortLabel: '04 Data & Compliance',
    title: 'Data Protection & Compliance',
    summary:
      'Protecting sensitive fields cryptographically at the edge and mapping live posture drift to regulatory controls.',
    labs: [
      {
        num: '08',
        id: 'data-byok',
        rolePlayDescription:
          'In this lab, you switch across Customer, Data/AI Analyst, and DPO roles—tokenizing PII/PCI at the edge, encrypting with browser WebCrypto keys, and proving irreversible key shredding.'
      },
      {
        num: '09',
        id: 'grc-compliance',
        rolePlayDescription:
          'In this lab, you work as a Cloud Engineer and GRC Auditor—injecting multi-cloud drift, tracing impact across BNM RMiT, ISO 27001, and NIST CSF 2.0, and enforcing fail-closed evidence checks.'
      }
    ]
  }
];

export const LabCatalogSection: React.FC<LabCatalogSectionProps> = ({
  onLaunchLab,
  onSelectCaseStudy
}) => {
  const visibleTracks = LEARNING_TRACKS.map((track) => ({
    ...track,
    labs: track.labs.filter((entry) => isLabPublic(LIVE_LAB_MANIFESTS[entry.id]))
  })).filter((track) => track.labs.length > 0);

  return (
    <section aria-label="Zero Trust Learning Tracks">
      <nav className="home-track-index" aria-label="Jump to learning track">
        <span className="home-track-index-label">Tracks</span>
        {visibleTracks.map((track) => (
          <a key={track.id} href={`#${track.id}`} className="home-track-jump">
            {track.shortLabel}
          </a>
        ))}
      </nav>

      <div className="home-tracks-list">
        {visibleTracks.map((track) => (
          <section
            key={track.id}
            id={track.id}
            className="home-track-section"
            aria-labelledby={`${track.id}-heading`}
          >
            <div className="home-track-header">
              <div>
                <div className="home-track-heading-row">
                  <span className="home-track-num">{track.index}</span>
                  <h2 id={`${track.id}-heading`} className="home-track-title">
                    {track.title}
                  </h2>
                </div>
                <p className="home-track-summary">{track.summary}</p>
              </div>
              <span className="home-track-count">
                {track.labs.length} {track.labs.length === 1 ? 'lab' : 'labs'}
              </span>
            </div>

            <div className="home-lab-grid">
              {track.labs.map((entry) => {
                const manifest = LIVE_LAB_MANIFESTS[entry.id];
                const roleCount = manifest.seats.length;

                return (
                  <article
                    key={entry.id}
                    className="home-lab-card"
                    onClick={() => onLaunchLab(entry.id)}
                  >
                    <div>
                      <div className="home-lab-meta">
                        <span className="home-lab-domain">
                          {entry.num} · {manifest.domainLabel}
                        </span>
                        <span className="home-lab-roles">
                          {roleCount} {roleCount === 1 ? 'role' : 'roles'}
                        </span>
                      </div>

                      <h3 className="home-lab-title">{manifest.title}</h3>
                      <p className="home-lab-desc">{entry.rolePlayDescription}</p>
                    </div>

                    <div className="home-lab-footer">
                      <button
                        type="button"
                        className="home-lab-open"
                        onClick={(event) => {
                          event.stopPropagation();
                          onLaunchLab(entry.id);
                        }}
                      >
                        <span>Open lab</span>
                        <span className="home-lab-arrow" aria-hidden="true">
                          <ArrowRight size={14} />
                        </span>
                      </button>

                      {entry.caseStudyId && (
                        <button
                          type="button"
                          className="home-lab-case-study"
                          onClick={(event) => {
                            event.stopPropagation();
                            onSelectCaseStudy(entry.caseStudyId!);
                          }}
                        >
                          Case study
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
};
