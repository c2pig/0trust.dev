import React, { useEffect, useState } from 'react';
import { LIVE_LAB_MANIFESTS, isLabPublic, type LabManifest } from '../contracts/labManifest';
import { CampusHallSvg } from '../components/campus/CampusHallSvg';
import { BoothModal } from '../components/campus/BoothModal';
import { BadgingDeskModal } from '../components/campus/BadgingDeskModal';

export interface CampusPageProps {
  onLaunchLab: (labId: LabManifest['id']) => void;
}

const ORDERED_LEFT_AISLE: LabManifest['id'][] = [
  'workforce-journey',
  'agentic-transaction',
  'devsecops-gatekeeper',
  'data-byok',
  'grc-compliance'
];

const ORDERED_RIGHT_AISLE: LabManifest['id'][] = [
  'secops-resilience',
  'sase-tunnel',
  'secops-soar',
  'resilience-tabletop'
];

const LAB_NUMBER_MAP: Record<LabManifest['id'], string> = {
  'workforce-journey': 'Lab 1',
  'agentic-transaction': 'Lab 2',
  'secops-resilience': 'Lab 3',
  'devsecops-gatekeeper': 'Lab 4',
  'sase-tunnel': 'Lab 5',
  'secops-soar': 'Lab 6',
  'data-byok': 'Lab 7',
  'grc-compliance': 'Lab 8',
  'resilience-tabletop': 'Lab 9'
};

export const CampusPage: React.FC<CampusPageProps> = ({ onLaunchLab }) => {
  const [selectedLabId, setSelectedLabId] = useState<LabManifest['id'] | null>(null);
  const [highlightedLabId, setHighlightedLabId] = useState<LabManifest['id'] | null>(null);
  const [isBadgingOpen, setIsBadgingOpen] = useState(false);
  const [consultantName, setConsultantName] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedLabId(null);
        setIsBadgingOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const visibleLeftAisle = ORDERED_LEFT_AISLE.filter((id) => isLabPublic(LIVE_LAB_MANIFESTS[id]));
  const visibleRightAisle = ORDERED_RIGHT_AISLE.filter((id) => isLabPublic(LIVE_LAB_MANIFESTS[id]));
  const visibleStationCount = visibleLeftAisle.length + visibleRightAisle.length;

  const selectedManifest = selectedLabId ? LIVE_LAB_MANIFESTS[selectedLabId] : null;

  const renderDockChip = (labId: LabManifest['id'], isTeal = false) => {
    const manifest = LIVE_LAB_MANIFESTS[labId];
    return (
      <button
        key={labId}
        type="button"
        className={`campus-booth-chip${isTeal ? ' is-teal' : ''}${
          highlightedLabId === labId ? ' is-highlighted' : ''
        }`}
        onMouseEnter={() => setHighlightedLabId(labId)}
        onMouseLeave={() => setHighlightedLabId(null)}
        onClick={() => setSelectedLabId(labId)}
      >
        <span className="campus-booth-chip-code">{LAB_NUMBER_MAP[labId]}</span>
        <span>{manifest.domainLabel}</span>
      </button>
    );
  };

  return (
    <div className="home-shell campus-theme">
      <main className="campus-shell">
      <section className="campus-header-bar" aria-label="Security Operations Lab Header">
        <div>
          <div className="campus-header-eyebrow">0trust.dev · Hands-On Simulations</div>
          <h1 className="campus-header-title">Security Operations Lab</h1>
          <p className="campus-header-subtitle">
            Select any of the {visibleStationCount} stations below to inspect its brief. Registration at the Badging
            Desk is required for 12-hour console access.
          </p>
        </div>

        <div className="campus-header-actions">
          <button
            type="button"
            className={`campus-badge-pill${consultantName ? ' cleared' : ''}`}
            onClick={() => setIsBadgingOpen(true)}
          >
            <span className="campus-dot" aria-hidden="true" />
            <span>
              {consultantName
                ? `${consultantName} · Pass Active (12h)`
                : 'Visitor · Register for Lab Access'}
            </span>
          </button>
        </div>
      </section>

      <section className="campus-hall-stage" aria-label="Interactive Lab Floor">
        <CampusHallSvg
          highlightedLabId={highlightedLabId}
          consultantName={consultantName}
          onSelectLab={(labId) => setSelectedLabId(labId)}
          onHoverLab={(labId) => setHighlightedLabId(labId)}
          onOpenBadgingDesk={() => setIsBadgingOpen(true)}
        />
      </section>

      <section className="campus-dock" aria-label="Station Directory">
        <div className="campus-dock-header">
          <span>
            <strong>Station Directory</strong> — Hover to highlight on the floor, or click to view
            the brief.
          </span>
        </div>

        <div className="campus-dock-aisles">
          {visibleLeftAisle.length > 0 && (
            <div className="campus-aisle-box">
              <div className="campus-aisle-label cobalt">
                Aisle A · Security &amp; Governance ({visibleLeftAisle.length} {visibleLeftAisle.length === 1 ? 'Lab' : 'Labs'})
              </div>
              <div className="campus-chip-row">
                {visibleLeftAisle.map((id) => renderDockChip(id, false))}
              </div>
            </div>
          )}

          {visibleRightAisle.length > 0 && (
            <div className="campus-aisle-box">
              <div className="campus-aisle-label teal">
                Aisle B · SecOps &amp; CISO War Room ({visibleRightAisle.length} {visibleRightAisle.length === 1 ? 'Lab' : 'Labs'})
              </div>
              <div className="campus-chip-row">
                {visibleRightAisle.map((id) => renderDockChip(id, true))}
              </div>
            </div>
          )}
        </div>
      </section>

      <BoothModal
        manifest={selectedManifest}
        consultantName={consultantName}
        onClose={() => setSelectedLabId(null)}
        onOpenBadgingDesk={() => setIsBadgingOpen(true)}
        onLaunchLab={onLaunchLab}
      />

      <BadgingDeskModal
        isOpen={isBadgingOpen}
        consultantName={consultantName}
        onClose={() => setIsBadgingOpen(false)}
        onPreviewBadge={(name) => setConsultantName(name)}
      />
      </main>
    </div>
  );
};
