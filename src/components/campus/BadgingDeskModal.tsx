import React, { useState } from 'react';

export interface BadgingDeskModalProps {
  isOpen: boolean;
  consultantName: string | null;
  onClose: () => void;
  onPreviewBadge: (name: string | null) => void;
}

const BADGING_DESK_URL =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_BADGING_DESK_URL ?? '';

export const BadgingDeskModal: React.FC<BadgingDeskModalProps> = ({
  isOpen,
  consultantName,
  onClose,
  onPreviewBadge
}) => {
  const [previewInput, setPreviewInput] = useState(consultantName ?? '');

  if (!isOpen) return null;

  const handlePreviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = previewInput.trim();
    if (!trimmed) return;
    onPreviewBadge(trimmed);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badging-desk-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="campus-modal-card" style={{ maxWidth: '540px' }}>
        <div className="campus-modal-head">
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-2xs)',
                fontWeight: 700,
                color: 'var(--code-cyan)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}
            >
              Zero Trust Inc. · Center Island
            </div>
            <h2
              id="badging-desk-modal-title"
              style={{ margin: '4px 0 0', fontSize: 'var(--text-lg)', fontWeight: 700, color: '#ffffff' }}
            >
              Identity &amp; Badging Desk
            </h2>
          </div>
          <button type="button" className="campus-btn-close" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="campus-modal-body">
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Check in as a <strong style={{ color: 'var(--text-primary)' }}>12-Hour Contingent Security Consultant</strong>.
            Your ephemeral clearance badge lets you step into all 9 security booths with your verified name on every defender console.
          </p>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>Zero Trust Perimeter Flow (Phases 2–4)</strong>
            <span>1. <strong>Microsoft Entra:</strong> Passwordless Email OTP self-registration.</span>
            <span>2. <strong>Okta JIT Federation:</strong> Issues your 12h consultant badge &amp; 9-lab app tiles.</span>
            <span>3. <strong>Cloudflare Access:</strong> Unlocks <code>lab.0trust.dev/*</code> and auto-revokes after 12 hours.</span>
          </div>

          {BADGING_DESK_URL ? (
            <div className="campus-modal-footer">
              <button type="button" className="campus-btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <a
                href={BADGING_DESK_URL}
                className="btn-primary"
                style={{ textDecoration: 'none' }}
              >
                Continue to Entra / Okta Check-In ↗
              </a>
            </div>
          ) : (
            <form onSubmit={handlePreviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label
                htmlFor="campus-preview-name"
                style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-primary)' }}
              >
                Phase 1 Preview: Simulate Consultant Name on Campus Floor
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  id="campus-preview-name"
                  type="text"
                  value={previewInput}
                  onChange={(e) => setPreviewInput(e.target.value)}
                  placeholder="e.g., Alex Morgan"
                  style={{
                    flex: '1 1 200px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-strong)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-primary)',
                    background: 'var(--bg-surface)'
                  }}
                />
                <button type="submit" className="btn-primary">
                  Preview Badge
                </button>
                {consultantName && (
                  <button
                    type="button"
                    className="campus-btn-ghost"
                    onClick={() => {
                      onPreviewBadge(null);
                      setPreviewInput('');
                      onClose();
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
              <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>
                Live Entra Email OTP + Okta JIT federation activates in Phase 2 (`VITE_BADGING_DESK_URL`). All 9 lab booths remain directly accessible today.
              </span>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
