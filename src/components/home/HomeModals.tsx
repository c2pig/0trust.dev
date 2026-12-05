import React from 'react';
import { Check, CheckCircle2, Copy, Eye, Lock, Mail, ShieldCheck, X } from 'lucide-react';

export type CaseStudyId = 'workforce' | 'supply-chain';

interface CaseStudyDetail {
  id: CaseStudyId;
  title: string;
  badge: string;
  problem: string;
  outcome: string;
  controls: { title: string; description: string }[];
}

export const CASE_STUDIES: Record<CaseStudyId, CaseStudyDetail> = {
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

export interface CaseStudyModalProps {
  activeCaseStudy: CaseStudyId | null;
  onClose: () => void;
  onLaunchExperience: () => void;
}

export const CaseStudyModal: React.FC<CaseStudyModalProps> = ({
  activeCaseStudy,
  onClose,
  onLaunchExperience
}) => {
  if (!activeCaseStudy) return null;
  const study = CASE_STUDIES[activeCaseStudy];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge" style={{ marginBottom: '6px' }}>
              {study.badge}
            </span>
            <h2
              id="case-study-title"
              style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}
            >
              {study.title}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClose}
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
            <p style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{study.problem}</p>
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
            <p style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{study.outcome}</p>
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
              {study.controls.map((ctrl) => (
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
            <button type="button" className="btn" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-emerald"
              onClick={() => {
                onClose();
                onLaunchExperience();
              }}
            >
              Try Live Lab →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// XOR-obfuscated char codes so the raw address and mailto: never appear in static HTML or JS bundles
const CONTACT_EMAIL_KEY = 0x5a;
const CONTACT_EMAIL_BYTES = [59, 41, 49, 26, 106, 46, 40, 47, 41, 46, 116, 62, 63, 44];

function decodeContactEmail(): string {
  return CONTACT_EMAIL_BYTES.map((byte) => String.fromCharCode(byte ^ CONTACT_EMAIL_KEY)).join('');
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [revealedEmail, setRevealedEmail] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) {
      setRevealedEmail(null);
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleReveal = () => {
    setRevealedEmail(decodeContactEmail());
  };

  const handleCopy = async () => {
    if (!revealedEmail) return;
    try {
      await navigator.clipboard.writeText(revealedEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable; user can still use the visible address or mailto link
    }
  };

  const mailtoPrefix = String.fromCharCode(109, 97, 105, 108, 116, 111, 58);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-title"
      onClick={onClose}
    >
      <div
        className="modal-window"
        style={{ maxWidth: '520px' }}
        onClick={(e) => e.stopPropagation()}
      >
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
            onClick={onClose}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', flexWrap: 'wrap' }}>
              <Mail size={15} color="#059669" />
              <span style={{ fontWeight: 600 }}>Email:</span>
              {revealedEmail ? (
                <>
                  <a href={`${mailtoPrefix}${revealedEmail}`}>{revealedEmail}</a>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={handleCopy}
                    aria-label="Copy email address"
                    style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    {copied ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleReveal}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  <Eye size={13} />
                  <span>Reveal Email</span>
                </button>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
              <Lock size={15} color="#2563eb" />
              <span style={{ fontWeight: 600 }}>GitHub:</span>
              <a href="https://github.com/c2pig" target="_blank" rel="noopener noreferrer">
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
            <button type="button" className="btn btn-dark" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
