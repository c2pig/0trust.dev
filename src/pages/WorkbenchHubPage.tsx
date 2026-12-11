import React, { useEffect, useState } from 'react';
import type { WorkbenchId } from '../contracts/workbenchCatalog';
import { HUB_TRACKS } from '../contracts/hubContent';
import { ArchitectureDialog } from '../components/hub/ArchitectureDialog';
import { TrackShelf, deptAnchorId } from '../components/hub/DepartmentCards';
import { HubFooter, HubHeader } from '../components/hub/HubChrome';
import { PassDialog } from '../components/hub/PassDialog';
import '../styles/hub.css';

interface AuthMeResponse {
  authenticated?: boolean;
  name?: string | null;
  expiresAt?: string | null;
}

/** Scroll to the department named in the URL hash and flash it briefly. */
function focusDepartmentFromHash(): void {
  const id = window.location.hash.replace(/^#/, '');
  if (!id) return;
  const el = document.getElementById(deptAnchorId(id as WorkbenchId));
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  el.classList.add('is-flash');
  window.setTimeout(() => el.classList.remove('is-flash'), 1600);
}

export const WorkbenchHubPage: React.FC = () => {
  const [signedIn, setSignedIn] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [passOpen, setPassOpen] = useState(false);
  const [diagramId, setDiagramId] = useState<WorkbenchId | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (!res.ok) return;
        const data = (await res.json()) as AuthMeResponse;
        if (!cancelled && data.authenticated) {
          setSignedIn(true);
          setName(data.name ?? null);
          setExpiresAt(data.expiresAt ?? null);
        }
      } catch {
        /* signed-out view is the safe default */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    focusDepartmentFromHash();
    window.addEventListener('hashchange', focusDepartmentFromHash);
    return () => window.removeEventListener('hashchange', focusDepartmentFromHash);
  }, []);

  return (
    <div className="hub">
      <HubHeader
        variant="lab"
        signedIn={signedIn}
        name={name}
        expiresAt={expiresAt}
        onGetPass={() => setPassOpen(true)}
      />
      <main>
        <section className="hub-hero" aria-labelledby="hub-lab-title">
          <h1 id="hub-lab-title">Where would you like to work today?</h1>
          <p className="hub-lead">
            Each department is a hands-on scenario. Open its card to see the steps, or launch it.
          </p>
        </section>

        <div className="hub-shelves">
          {HUB_TRACKS.map((t) => (
            <TrackShelf
              key={t.letter}
              letter={t.letter}
              title={t.title}
              blurb={t.blurb}
              ids={t.workbenchIds}
              onOpenDiagram={setDiagramId}
            />
          ))}
        </div>
      </main>
      <HubFooter note="The pass lasts 12 hours, then expires on its own." />
      <PassDialog open={passOpen} onClose={() => setPassOpen(false)} />
      <ArchitectureDialog workbenchId={diagramId} onClose={() => setDiagramId(null)} />
    </div>
  );
};
