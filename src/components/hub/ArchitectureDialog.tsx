import React, { useEffect, useRef } from 'react';
import type { WorkbenchId } from '../../contracts/workbenchCatalog';
import { HUB_CONTENT } from '../../contracts/hubContent';
import agenticAiSvg from '../../assets/diagrams/agentic-ai.svg';
import workforceIdentitySvg from '../../assets/diagrams/workforce-identity.svg';
import devsecopsSupplyChainSvg from '../../assets/diagrams/devsecops-supply-chain.svg';
import saseDataSecopsSvg from '../../assets/diagrams/sase-data-secops.svg';
import agentFederatedIdentitySvg from '../../assets/diagrams/agent-federated-identity.svg';
import aiSecopsSvg from '../../assets/diagrams/ai-secops.svg';

const DIAGRAM_SVGS: Record<WorkbenchId, string> = {
  'agentic-ai': agenticAiSvg,
  'workforce-identity': workforceIdentitySvg,
  'devsecops-supply-chain': devsecopsSupplyChainSvg,
  'sase-data-secops': saseDataSecopsSvg,
  'agent-federated-identity': agentFederatedIdentitySvg,
  'ai-secops': aiSecopsSvg
};

export interface ArchitectureDialogProps {
  workbenchId: WorkbenchId | null;
  onClose: () => void;
}

/** Mid-level container & trust-boundary architecture popup. */
export const ArchitectureDialog: React.FC<ArchitectureDialogProps> = ({ workbenchId, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (workbenchId && !dlg.open) {
      dlg.showModal();
      dlg.scrollTop = 0;
    }
    if (!workbenchId && dlg.open) dlg.close();
  }, [workbenchId]);

  const content = workbenchId ? HUB_CONTENT[workbenchId] : null;
  const diagramSrc = workbenchId ? DIAGRAM_SVGS[workbenchId] : null;

  return (
    <dialog
      ref={ref}
      className="hub-dialog hub-arch-dialog"
      aria-labelledby="hub-dialog-title"
      aria-describedby="hub-dialog-summary"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {content && diagramSrc && (
        <>
          <div className="hub-dialog-bar">
            <h3 id="hub-dialog-title" className="hub-sr-only">
              {content.title} · architecture
            </h3>
            <p id="hub-dialog-summary" className="hub-sr-only">
              {content.diagram.summary}
            </p>
            <button type="button" className="hub-btn hub-btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
          <div className="hub-dialog-svg-wrap">
            <img
              className="hub-dialog-svg"
              src={diagramSrc}
              alt={content.diagram.alt}
              width={1280}
              height={620}
            />
          </div>
        </>
      )}
    </dialog>
  );
};
