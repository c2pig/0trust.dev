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
        <div className={`campus-modal-head ${isSecOps ? 'is-teal' : ''}`}>
          <div>
            <div className="campus-modal-eyebrow">
              {manifest.domainLabel} ·{' '}
              {isSecOps ? 'Aisle B · SecOps & CISO' : 'Aisle A · Security & Governance'}
            </div>
            <h2 id="campus-booth-modal-title" className="campus-modal-title">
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
                Simulation Roles ({manifest.seats.length})
              </strong>
              <span style={{ color: 'var(--text-muted)' }}>
                Switch between attacker and defender views inside the lab
              </span>
            </div>

            <div className="campus-seat-list">
              {manifest.seats.map((seat) => {
                const isPrimary = seat.id === manifest.primarySecuritySeatId;

                return (
                  <div key={seat.id} className={`campus-seat-row ${isPrimary ? 'is-primary' : ''}`}>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {isPrimary ? (
                          consultantName ? (
                            <>
                              {consultantName} (You) ·{' '}
                              <span style={{ color: 'var(--accent-primary-ink)' }}>
                                {seat.roleLabel}
                              </span>
                            </>
                          ) : (
                            <>
                              You are the{' '}
                              <span style={{ color: 'var(--accent-primary-ink)' }}>
                                {seat.roleLabel}
                              </span>
                            </>
                          )
                        ) : (
                          <>
                            {seat.persona} ·{' '}
                            <span style={{ color: 'var(--text-secondary)' }}>
                              {seat.roleLabel}
                            </span>
                          </>
                        )}
                      </div>
                      <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
                        Console: {seat.appLabel}
                      </div>
                    </div>
                    <span className="campus-seat-tag">
                      {isPrimary ? 'Your Defender Console' : 'Simulation Trigger'}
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
            <span>{consultantName ? `Badge Active (${consultantName})` : 'Registration required (12h access pass)'}</span>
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
                Register for 12h Access Pass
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
              className="btn btn-primary"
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
