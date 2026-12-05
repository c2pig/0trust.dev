import React from 'react';
import { resolveLabTargetUrl, type LabManifest } from '../../contracts/labManifest';

export interface BoothModalProps {
  manifest: LabManifest | null;
  consultantName: string | null;
  onClose: () => void;
  onOpenBadgingDesk: () => void;
  onLaunchLab: (labId: LabManifest['id']) => void;
}

export const BoothModal: React.FC<BoothModalProps> = ({
  manifest,
  consultantName,
  onClose,
  onOpenBadgingDesk,
  onLaunchLab
}) => {
  if (!manifest) return null;

  const isSecOps = manifest.hallTrack === 'secops-ciso';
  const targetUrl = resolveLabTargetUrl(manifest);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="campus-booth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="campus-modal-card">
        <div className={`campus-modal-head ${isSecOps ? 'is-amber' : ''}`}>
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-2xs)',
                fontWeight: 700,
                color: isSecOps ? 'var(--code-amber)' : 'var(--code-cyan)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}
            >
              {manifest.domainLabel} · Archetype {manifest.archetype} ·{' '}
              {isSecOps ? 'Aisle B · SecOps & CISO' : 'Aisle A · Security & Governance'}
            </div>
            <h2
              id="campus-booth-modal-title"
              style={{ margin: '4px 0 0', fontSize: 'var(--text-lg)', fontWeight: 700, color: '#ffffff' }}
            >
              {manifest.title}
            </h2>
          </div>
          <button type="button" className="campus-btn-close" onClick={onClose}>
            Exit Booth
          </button>
        </div>

        <div className="campus-modal-body">
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {manifest.description}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '6px',
                fontSize: 'var(--text-xs)'
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>
                Role-Switcher Seats ({manifest.seats.length})
              </strong>
              <span style={{ color: 'var(--text-muted)' }}>
                Trigger seats stay unlocked for single-consultant simulation
              </span>
            </div>

            <div className="campus-seat-list">
              {manifest.seats.map((seat) => {
                const isPrimary = seat.id === manifest.primarySecuritySeatId;
                const personaText =
                  isPrimary && consultantName ? `${consultantName} (You)` : seat.persona;

                return (
                  <div key={seat.id} className={`campus-seat-row ${isPrimary ? 'is-primary' : ''}`}>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {personaText} ·{' '}
                        <span style={{ color: isPrimary ? 'var(--accent-primary-ink)' : 'var(--text-secondary)' }}>
                          {seat.roleLabel}
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
                        Console: {seat.appLabel}
                      </div>
                    </div>
                    <span className="campus-seat-tag">
                      {isPrimary ? 'Your Defender Seat' : 'Unlocked Trigger Seat'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-secondary)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '8px'
            }}
          >
            <span>
              Endpoint: <code style={{ fontFamily: 'var(--font-mono)' }}>{targetUrl}</code>
            </span>
            <span>{consultantName ? `Badge Active (${consultantName})` : 'Phase 1: Direct preview enabled'}</span>
          </div>

          <div className="campus-modal-footer">
            {!consultantName ? (
              <button
                type="button"
                className="campus-btn-ghost"
                onClick={() => {
                  onClose();
                  onOpenBadgingDesk();
                }}
              >
                Request 12h Clearance Badge
              </button>
            ) : (
              <span
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--accent-emerald-ink)',
                  background: 'var(--accent-emerald-dim)',
                  border: '1px solid var(--accent-emerald-border)',
                  padding: '7px 12px',
                  borderRadius: '8px'
                }}
              >
                Cleared as {consultantName}
              </span>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={() => onLaunchLab(manifest.id)}
            >
              Launch Live Lab Console ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
