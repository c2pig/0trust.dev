import React, { useEffect, useState } from 'react';
import type { WorkbenchId } from '../contracts/workbenchCatalog';
import { HUB_CONTENT, HUB_TRACKS } from '../contracts/hubContent';
import { ArchitectureDialog } from '../components/hub/ArchitectureDialog';
import { LabDepartmentCard, deptAnchorId } from '../components/hub/DepartmentCards';
import { HubFooter, HubHeader, HubStrip } from '../components/hub/HubChrome';
import '../styles/hub.css';

interface AuthMeResponse {
  authenticated?: boolean;
  name?: string | null;
}

const departmentCount = HUB_TRACKS.reduce((n, t) => n + t.workbenchIds.length, 0);
const minutes = Object.values(HUB_CONTENT).map((c) => c.minutes);
const minuteRange = `${Math.min(...minutes)}–${Math.max(...minutes)}`;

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
  const [initial, setInitial] = useState<string | null>(null);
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
          setInitial(data.name ? data.name.slice(0, 1) : null);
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
      <HubHeader variant="lab" signedIn={signedIn} initial={initial} />
      <main>
        <section className="hub-hero" aria-labelledby="hub-lab-title">
          <h1 id="hub-lab-title">Where would you like to work today?</h1>
          <p className="hub-lead">
            Each department is a hands-on scenario with its own roles. Start one and see the outcome as it
            happens.
          </p>
          <HubStrip
            label="Before you start"
            items={[
              { badge: String(departmentCount), title: 'Departments', text: 'Across three tracks' },
              { badge: minuteRange, title: 'Minutes each', text: 'Start anywhere' },
              { badge: '12h', title: 'Free pass', text: 'One quick registration' }
            ]}
          />
        </section>

        {HUB_TRACKS.map((t) => (
          <section key={t.letter} className="hub-track">
            <div className="hub-track-head">
              <span className="hub-eyebrow">Track {t.letter}</span>
              <h2>{t.title}</h2>
              <p>{t.blurb}</p>
            </div>
            <div className="hub-cards hub-cards-lab">
              {t.workbenchIds.map((id) => (
                <LabDepartmentCard key={id} id={id} onOpenDiagram={setDiagramId} />
              ))}
            </div>
          </section>
        ))}
      </main>
      <HubFooter note="The pass lasts 12 hours, then expires on its own." />
      <ArchitectureDialog workbenchId={diagramId} onClose={() => setDiagramId(null)} />
    </div>
  );
};
