import React, { useEffect, useState } from 'react';
import { LIVE_LAB_MANIFESTS, isLabPublic, type LabManifest } from '../contracts/labManifest';
import { LabTopologyMap } from '../components/labs/LabTopologyMap';
import { LabBriefModal } from '../components/labs/LabBriefModal';
import { AccessRegistrationModal } from '../components/labs/AccessRegistrationModal';

export interface LabDirectoryPageProps {
  onLaunchLab: (labId: LabManifest['id']) => void;
}

const ORDERED_TRACK_A: LabManifest['id'][] = [
  'workforce-journey',
  'agentic-transaction',
  'devsecops-gatekeeper',
  'data-byok',
  'grc-compliance'
];

const ORDERED_TRACK_B: LabManifest['id'][] = [
  'secops-resilience',
  'sase-tunnel',
  'secops-soar',
  'resilience-tabletop'
];

export const LabDirectoryPage: React.FC<LabDirectoryPageProps> = ({ onLaunchLab }) => {
  const [selectedLabId, setSelectedLabId] = useState<LabManifest['id'] | null>(null);
  const [highlightedLabId, setHighlightedLabId] = useState<LabManifest['id'] | null>(null);
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [operatorName, setOperatorName] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedLabId(null);
        setIsRegistrationOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const visibleTrackA = ORDERED_TRACK_A.filter((id) => isLabPublic(LIVE_LAB_MANIFESTS[id]));
  const visibleTrackB = ORDERED_TRACK_B.filter((id) => isLabPublic(LIVE_LAB_MANIFESTS[id]));
  const visibleLabCount = visibleTrackA.length + visibleTrackB.length;

  const selectedManifest = selectedLabId ? LIVE_LAB_MANIFESTS[selectedLabId] : null;

  const renderLabChip = (labId: LabManifest['id'], isTeal = false) => {
    const manifest = LIVE_LAB_MANIFESTS[labId];
    return (
      <button
        key={labId}
        type="button"
        className={`workbench-lab-chip${isTeal ? ' is-teal' : ''}${
          highlightedLabId === labId ? ' is-highlighted' : ''
        }`}
        onMouseEnter={() => setHighlightedLabId(labId)}
        onMouseLeave={() => setHighlightedLabId(null)}
        onClick={() => setSelectedLabId(labId)}
      >
        <span className="workbench-lab-chip-code">{manifest.id}</span>
        <span>{manifest.domainLabel}</span>
      </button>
    );
  };

  return (
    <div className="home-shell workbench-theme">
      <main className="workbench-shell">
        <section className="workbench-header-bar" aria-label="Security Operations Lab Header">
          <div>
            <div className="workbench-header-eyebrow">0trust.dev · Hands-On Simulations</div>
            <h1 className="workbench-header-title">Security Operations Lab</h1>
            <p className="workbench-header-subtitle">
              Select any of the {visibleLabCount} labs below to inspect its brief. Registration via
              JIT Access Enrollment is required for 12-hour console access.
            </p>
          </div>

          <div className="workbench-header-actions">
            <button
              type="button"
              className={`workbench-badge-pill${operatorName ? ' cleared' : ''}`}
              onClick={() => setIsRegistrationOpen(true)}
            >
              <span className="workbench-dot" aria-hidden="true" />
              <span>
                {operatorName
                  ? `${operatorName} · Pass Active (12h)`
                  : 'JIT Access Enrollment · Register for Lab Access'}
              </span>
            </button>
          </div>
        </section>

        <section className="workbench-topology-stage" aria-label="Interactive Lab Topology">
          <LabTopologyMap
            highlightedLabId={highlightedLabId}
            operatorName={operatorName}
            onSelectLab={(labId) => setSelectedLabId(labId)}
            onHoverLab={(labId) => setHighlightedLabId(labId)}
            onOpenAccessRegistration={() => setIsRegistrationOpen(true)}
          />
        </section>

        <section className="workbench-catalog" aria-label="Lab Catalog">
          <div className="workbench-catalog-header">
            <span>
              <strong>Lab Catalog</strong> — Hover to highlight on the topology map, or click to view
              the brief.
            </span>
          </div>

          <div className="workbench-catalog-tracks">
            {visibleTrackA.length > 0 && (
              <div className="workbench-track-box">
                <div className="workbench-track-label cobalt">
                  Track A · Security &amp; Governance ({visibleTrackA.length}{' '}
                  {visibleTrackA.length === 1 ? 'Lab' : 'Labs'})
                </div>
                <div className="workbench-chip-row">
                  {visibleTrackA.map((id) => renderLabChip(id, false))}
                </div>
              </div>
            )}

            {visibleTrackB.length > 0 && (
              <div className="workbench-track-box">
                <div className="workbench-track-label teal">
                  Track B · SecOps &amp; CISO War Room ({visibleTrackB.length}{' '}
                  {visibleTrackB.length === 1 ? 'Lab' : 'Labs'})
                </div>
                <div className="workbench-chip-row">
                  {visibleTrackB.map((id) => renderLabChip(id, true))}
                </div>
              </div>
            )}
          </div>
        </section>

        <LabBriefModal
          manifest={selectedManifest}
          operatorName={operatorName}
          onClose={() => setSelectedLabId(null)}
          onOpenAccessRegistration={() => setIsRegistrationOpen(true)}
          onLaunchLab={onLaunchLab}
        />

        <AccessRegistrationModal
          isOpen={isRegistrationOpen}
          operatorName={operatorName}
          onClose={() => setIsRegistrationOpen(false)}
          onPreviewBadge={(name) => setOperatorName(name)}
        />
      </main>
    </div>
  );
};
