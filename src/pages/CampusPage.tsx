import React, { useEffect, useState } from 'react';
import { LIVE_LAB_MANIFESTS, type LabManifest } from '../contracts/labManifest';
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
    <main className="campus-shell">
      <section className="campus-header-bar" aria-label="Zero Trust Campus Header">
        <div>
          <div className="campus-header-eyebrow">Zero Trust Inc. · Interactive Learning Campus</div>
          <h1 className="campus-header-title">Zero Trust Campus</h1>
          <p className="campus-header-subtitle">
            Guided Attack &amp; Defense Simulations across 9 interactive lab stations. Register your
            Security Pass at the Identity &amp; Badging Desk to personalize your defender seats.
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
                ? `${consultantName} · Security Pass Active (12h)`
                : 'Visitor Register Your Security Pass'}
            </span>
          </button>
        </div>
      </section>

      <section className="campus-hall-stage" aria-label="Interactive 3D Marketplace Floor">
        <CampusHallSvg
          highlightedLabId={highlightedLabId}
          consultantName={consultantName}
          onSelectLab={(labId) => setSelectedLabId(labId)}
          onHoverLab={(labId) => setHighlightedLabId(labId)}
          onOpenBadgingDesk={() => setIsBadgingOpen(true)}
        />
      </section>

      <section className="campus-dock" aria-label="Quick Booth Directory">
        <div className="campus-dock-header">
          <span>
            <strong>Quick Lab Navigator</strong> — Hover a station to highlight it on the campus
            floor, or click to inspect its Mission Brief.
          </span>
          <button
            type="button"
            className="campus-btn-ghost"
            onClick={() => setIsBadgingOpen(true)}
          >
            Register Your Security Pass
          </button>
        </div>

        <div className="campus-dock-aisles">
          <div className="campus-aisle-box">
            <div className="campus-aisle-label cobalt">Aisle A · Security &amp; Governance (5 Labs)</div>
            <div className="campus-chip-row">
              {ORDERED_LEFT_AISLE.map((id) => renderDockChip(id, false))}
            </div>
          </div>

          <div className="campus-aisle-box">
            <div className="campus-aisle-label teal">Aisle B · SecOps &amp; CISO War Room (4 Labs)</div>
            <div className="campus-chip-row">
              {ORDERED_RIGHT_AISLE.map((id) => renderDockChip(id, true))}
            </div>
          </div>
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
  );
};
