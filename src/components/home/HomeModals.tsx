import React from 'react';
import { Check, Copy, Eye, Lock, Mail, ShieldCheck, X } from 'lucide-react';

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
