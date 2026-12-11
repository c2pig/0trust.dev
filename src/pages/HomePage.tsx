import React, { useState } from 'react';
import { HUB_CONTENT, HUB_TRACKS } from '../contracts/hubContent';
import { DepartmentCarousel } from '../components/hub/DepartmentCards';
import { HubFooter, HubHeader, HubStrip } from '../components/hub/HubChrome';
import { PassDialog } from '../components/hub/PassDialog';
import '../styles/hub.css';

export interface HomePageProps {
  onOpenContact: () => void;
}

const departmentCount = HUB_TRACKS.reduce((n, t) => n + t.workbenchIds.length, 0);
const minutes = Object.values(HUB_CONTENT).map((c) => c.minutes);
const minuteRange = Math.min(...minutes) === Math.max(...minutes) ? `${minutes[0]}` : `${Math.min(...minutes)}–${Math.max(...minutes)}`;

export const HomePage: React.FC<HomePageProps> = ({ onOpenContact }) => {
  const [passOpen, setPassOpen] = useState(false);
  return (
  <div className="hub">
    <HubHeader variant="home" onGetPass={() => setPassOpen(true)} />
    <main>
      <section className="hub-hero" aria-labelledby="hub-home-title">
        <h1 id="hub-home-title">Learn modern security by trying it.</h1>
        <p className="hub-lead">
          Join a company built on modern security for 12 hours. Pick a department, play the part, and see
          how its controls respond.
        </p>
        <p className="hub-stats">
          {departmentCount} departments · {HUB_TRACKS.length} tracks · {minuteRange} min each · Open source on
          GitHub
        </p>
        <HubStrip
          label="How it works"
          items={[
            { badge: '01', title: 'Choose a department', text: 'Browse freely' },
            { badge: '02', title: 'Get a free 12-hour pass', text: 'Expires on its own' },
            { badge: '03', title: 'Play the scenario', text: 'Try each step, see the result' }
          ]}
        />
      </section>

      <DepartmentCarousel ids={HUB_TRACKS.flatMap((t) => t.workbenchIds)} />

      <aside className="hub-pass">
        <span>
          <b>Free 12-hour guest pass.</b> Sign in once, try every department.
        </span>
        <button type="button" className="hub-btn hub-btn-dark" onClick={() => setPassOpen(true)}>
          Get your pass
        </button>
      </aside>
    </main>
    <HubFooter
      note="0trust.dev · Personal security architecture and hands-on scenarios"
      onOpenContact={onOpenContact}
    />
    <PassDialog open={passOpen} onClose={() => setPassOpen(false)} />
  </div>
  );
};
