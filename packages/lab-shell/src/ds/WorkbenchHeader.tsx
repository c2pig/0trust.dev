import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface WorkbenchHeaderProps {
  title: string;
  icon?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

/**
 * Sticky Adaptive Lab Shell header matching EXPERIENCE_BLUEPRINT.md §2:
 * `[<- All Labs] <Capability Title> [Badge] ... [Mode / Tour / Layout / Reset]`
 */
export const WorkbenchHeader: React.FC<WorkbenchHeaderProps> = ({
  title,
  icon,
  backHref = '/',
  backLabel = 'All Labs',
  onBack,
  badge,
  actions
}) => {
  return (
    <header className="wb-header">
      <div className="wb-header-inner">
        <div className="wb-header-left">
          {onBack ? (
            <button type="button" className="btn btn-sm" onClick={onBack} title={backLabel}>
              <ArrowLeft size={13} />
              <span>{backLabel}</span>
            </button>
          ) : backHref ? (
            <a href={backHref} className="btn btn-sm" title={backLabel}>
              <ArrowLeft size={13} />
              <span>{backLabel}</span>
            </a>
          ) : null}
          <div className="wb-brand">
            {icon}
            <h1 className="wb-title">{title}</h1>
          </div>
          {badge}
        </div>
        {actions && <div className="wb-header-right">{actions}</div>}
      </div>
    </header>
  );
};
