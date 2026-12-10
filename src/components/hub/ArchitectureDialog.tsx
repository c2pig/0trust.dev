import React, { useEffect, useRef } from 'react';
import type { WorkbenchId } from '../../contracts/workbenchCatalog';
import { HUB_CONTENT } from '../../contracts/hubContent';

export interface ArchitectureDialogProps {
  workbenchId: WorkbenchId | null;
  onClose: () => void;
}

/** Four-column architecture popup. Dashed boxes are external services. */
export const ArchitectureDialog: React.FC<ArchitectureDialogProps> = ({ workbenchId, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (workbenchId && !dlg.open) dlg.showModal();
    if (!workbenchId && dlg.open) dlg.close();
  }, [workbenchId]);

  const content = workbenchId ? HUB_CONTENT[workbenchId] : null;

  return (
    <dialog
      ref={ref}
      className="hub-dialog"
      aria-labelledby="hub-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {content && (
        <>
          <div className="hub-dialog-head">
            <h3 id="hub-dialog-title">{content.title} · architecture</h3>
            <button type="button" className="hub-btn hub-btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
          <p className="hub-dialog-sum">{content.diagram.summary}</p>
          <div className="hub-dialog-grid">
            {content.diagram.columns.map((col) => (
              <div key={col.label} className="hub-dialog-col">
                <h5>{col.label}</h5>
                {col.nodes.map((n) => (
                  <div key={n.name} className={`hub-node${n.external ? ' is-external' : ''}`}>
                    <b>{n.name}</b>
                    <span>{n.detail}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className="hub-dialog-note">
            Solid border: built for this department. Dashed border: external service.
          </p>
        </>
      )}
    </dialog>
  );
};
