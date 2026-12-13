import React from 'react';
import { ArrowLeft, Crosshair } from 'lucide-react';

export interface LocatedStepBannerProps {
  from: string;
  onBack: () => void;
  backLabel?: string;
}

/**
 * Info banner shown in Self-drive after clicking "Show in Self-drive" from Guided mode.
 */
export const LocatedStepBanner: React.FC<LocatedStepBannerProps> = ({
  from,
  onBack,
  backLabel = 'Back to Guided'
}) => (
  <div className="wb-container">
    <div className="wb-located-banner" role="status">
      <span className="wb-located-text">
        <Crosshair size={15} aria-hidden="true" />
        <span>
          Showing where to do: <strong>{from}</strong>
        </span>
      </span>
      <button type="button" className="btn btn-primary btn-sm" onClick={onBack}>
        <ArrowLeft size={13} />
        <span>{backLabel}</span>
      </button>
    </div>
  </div>
);
