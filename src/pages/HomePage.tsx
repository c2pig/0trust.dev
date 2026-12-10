import React from 'react';
import { HUB_CONTENT, HUB_TRACKS } from '../contracts/hubContent';
import { DepartmentMap, HomeDepartmentCard } from '../components/hub/DepartmentCards';
import { HubFooter, HubHeader, HubStrip } from '../components/hub/HubChrome';
import '../styles/hub.css';

export interface HomePageProps {
  onOpenContact: () => void;
}

const departmentCount = HUB_TRACKS.reduce((n, t) => n + t.workbenchIds.length, 0);
const minutes = Object.values(HUB_CONTENT).map((c) => c.minutes);
const minuteRange = `${Math.min(...minutes)}–${Math.max(...minutes)}`;

export const HomePage: React.FC<HomePageProps> = ({ onOpenContact }) => (
  <div className="hub">
    <HubHeader variant="home" />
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

      <DepartmentMap ids={HUB_TRACKS.flatMap((t) => t.workbenchIds)} />

      <nav className="hub-jump" id="tracks" aria-label="Tracks">
        <span className="hub-eyebrow">Tracks</span>
        {HUB_TRACKS.map((t) => (
          <a key={t.letter} href={`#track-${t.letter.toLowerCase()}`}>
            {t.title}
          </a>
        ))}
      </nav>

      {HUB_TRACKS.map((t) => (
        <section key={t.letter} className="hub-track" id={`track-${t.letter.toLowerCase()}`}>
          <div className="hub-track-head">
            <span className="hub-eyebrow">Track {t.letter}</span>
            <h2>{t.title}</h2>
            <p>{t.blurb}</p>
          </div>
          <div className="hub-cards">
            {t.workbenchIds.map((id) => (
              <HomeDepartmentCard key={id} id={id} />
            ))}
          </div>
        </section>
      ))}
    </main>
    <HubFooter
      note="0trust.dev · Personal security architecture and hands-on scenarios"
      onOpenContact={onOpenContact}
    />
  </div>
);
