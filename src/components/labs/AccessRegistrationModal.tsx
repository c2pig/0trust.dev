import React, { useState } from 'react';

export interface AccessRegistrationModalProps {
  isOpen: boolean;
  operatorName: string | null;
  onClose: () => void;
  onPreviewBadge: (name: string | null) => void;
}

const ACCESS_ENROLLMENT_URL =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_ACCESS_ENROLLMENT_URL ??
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_BADGING_DESK_URL ??
  '';

export const AccessRegistrationModal: React.FC<AccessRegistrationModalProps> = ({
  isOpen,
  operatorName,
  onClose,
  onPreviewBadge
}) => {
  const [previewInput, setPreviewInput] = useState(operatorName ?? '');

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
      aria-labelledby="access-registration-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="workbench-modal-card" style={{ maxWidth: '540px' }}>
        <div className="workbench-modal-head">
          <div>
            <div className="workbench-modal-eyebrow">JIT Access Enrollment · 12h Session</div>
            <h2 id="access-registration-modal-title" className="workbench-modal-title">
              JIT Access Enrollment
            </h2>
          </div>
          <button type="button" className="workbench-btn-close" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="workbench-modal-body">
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Enroll as a <strong style={{ color: 'var(--text-primary)' }}>12-Hour Ephemeral Operator</strong>.
            Your ephemeral clearance pass lets you step into all 9 labs with your verified name on every defender console.
          </p>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
              lineHeight: 1.55
            }}
          >
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
              Email &amp; Privacy Notice
            </strong>
            Your email address is used solely for one-time passcode verification, 12-hour lab
            session provisioning, and automatic deprovisioning. It is never used for commercial,
            marketing, or third-party purposes, and your temporary account is automatically removed
            after 12 hours.
          </div>

          {ACCESS_ENROLLMENT_URL ? (
            <div className="workbench-modal-footer">
              <button type="button" className="workbench-btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <a
                href={ACCESS_ENROLLMENT_URL}
                className="btn btn-primary"
                style={{ textDecoration: 'none' }}
              >
                Continue to Entra / Okta Check-In ↗
              </a>
            </div>
          ) : (
            <form onSubmit={handlePreviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label
                htmlFor="workbench-preview-name"
                style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-primary)' }}
              >
                Simulate Operator Name in Lab Topology
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  id="workbench-preview-name"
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
                <button type="submit" className="btn btn-primary">
                  Apply Name
                </button>
                {operatorName && (
                  <button
                    type="button"
                    className="workbench-btn-ghost"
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
                Account registration via Entra Email OTP + Okta JIT check-in is required to access live lab consoles.
              </span>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
