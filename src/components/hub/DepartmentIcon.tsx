import React from 'react';
import type { WorkbenchId } from '../../contracts/workbenchCatalog';

const PATHS: Record<WorkbenchId, React.ReactNode> = {
  'workforce-identity': (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H21M17 12v3M20 12v2" />
    </>
  ),
  'agentic-ai': (
    <>
      <rect x="4" y="8" width="16" height="11" rx="3" />
      <path d="M12 4v4M9 13.5h.01M15 13.5h.01M9 16.5h6" />
    </>
  ),
  'agent-federated-identity': <path d="M4 9l8-5 8 5M6 9v8M10 9v8M14 9v8M18 9v8M4 20h16" />,
  'devsecops-supply-chain': <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
  'sase-data-secops': (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
      <path d="M9 12l2.2 2.2L15.5 10" />
    </>
  ),
  'ai-secops': (
    <>
      <path d="M4 5h16v11H8l-4 4V5z" />
      <path d="M9 10h6M9 13h4" />
    </>
  )
};

/** One simple line icon per department, in a tinted tile. */
export const DepartmentIcon: React.FC<{ id: WorkbenchId; large?: boolean }> = ({ id, large }) => (
  <span className={`hub-icon${large ? ' hub-icon-lg' : ''}`} aria-hidden="true">
    <svg viewBox="0 0 24 24">{PATHS[id]}</svg>
  </span>
);
