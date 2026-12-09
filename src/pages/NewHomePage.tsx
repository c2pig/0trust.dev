import React, { useState } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { WORKBENCH_CATALOG, type WorkbenchId } from '../contracts/workbenchCatalog';
import { PLATFORM_DIAGRAM, WORKBENCH_DIAGRAMS, type Diagram } from './landingDiagrams';
import '../styles/landing.css';

const HUB_URL = 'https://new-lab.0trust.dev/';
const GITHUB_URL = 'https://github.com/c2pig/0trust.dev';
const ARCHITECTURE_URL = `${GITHUB_URL}/blob/main/docs/ARCHITECTURE.md`;

interface WorkbenchCopy {
  roles: string;
  brief: string;
  operator: string;
  defender: string;
  missions: string[];
  group: 'identity' | 'operations';
}

// Visitor-facing wording per workbench. Ids and routes come from WORKBENCH_CATALOG.
const WORKBENCH_COPY: Record<WorkbenchId, WorkbenchCopy> = {
  'agentic-ai': {
    group: 'identity',
    roles: 'Sarah Chen · AI security',
    brief:
      'An AI assistant acts on behalf of a finance manager. You decide what it may do, and you stop it when it misbehaves.',
    operator: 'Sarah Chen, finance manager',
    defender: 'AI security consultant (you)',
    missions: [
      'Block a stolen static token and allow scoped delegation',
      'Block a poisoned tool request while a clean ticket keeps working',
      'Freeze one tool without stopping everyone else',
      'Stop a runaway agent loop'
    ]
  },
  'workforce-identity': {
    group: 'identity',
    roles: 'Maya Lin · SecOps',
    brief:
      'Staff receive access only when they need it, and only for 15 minutes. You respond when a session looks stolen.',
    operator: 'Maya Lin, finance operations',
    defender: 'SecOps analyst (you)',
    missions: [
      'Block standing admin and self-approval, allow a 15-minute approved grant',
      'Revoke a stolen session while other sessions stay active',
      'Stop a ransomware delete on protected backups',
      'Unlock break-glass access only with two approvers'
    ]
  },
  'agent-federated-identity': {
    group: 'identity',
    roles: 'Procurement · auditor',
    brief:
      'A procurement agent buys on a person’s behalf. Risky steps need a human approval, and every step is recorded for audit.',
    operator: 'Maya, procurement',
    defender: 'Auditor (you)',
    missions: [
      'Deny a replayed key and a wrong audience',
      'Deny self-approval and hold a mismatched invoice',
      'Reject an edited approval token',
      'Catch a tampered ledger entry'
    ]
  },
  'devsecops-supply-chain': {
    group: 'operations',
    roles: 'Jordan Lee · AppSec',
    brief:
      'Code ships through a policy gate. You tune the gate and prove compliance with evidence.',
    operator: 'Jordan Lee, release engineer',
    defender: 'AppSec and GRC (you)',
    missions: [
      'Block an unpinned action and a hard-coded secret, pass a pinned change',
      'Deny a public storage rule and pass a compliant build',
      'Stop a release when cloud posture drifts',
      'Restore the baseline and refresh the evidence'
    ]
  },
  'sase-data-secops': {
    group: 'operations',
    roles: 'Remote employee · SOC',
    brief:
      'Devices, data and alerts. You set the rules and the automation that contains an incident.',
    operator: 'Remote employee',
    defender: 'SOC analyst (you)',
    missions: [
      'Block an unmanaged device and allow a managed laptop',
      'Block a raw secret and tokenise normal customer data',
      'Shred one tenant key while other tenants stay readable',
      'Turn an impossible-travel alert into automatic containment'
    ]
  }
};

const PATHS = [
  {
    title: 'Look around',
    text: 'Browse every workbench and its architecture. No sign-in needed.',
    cta: 'Open the workbenches',
    href: '#workbenches'
  },
  {
    title: 'Read the overview',
    text: 'From business risk to controls to audit evidence, mapped to ISO 27001 and SOX.',
    cta: 'Go to the overview',
    href: '#overview'
  },
  {
    title: 'Try it hands-on',
    text: 'Get a 12-hour pass, then play both sides of a live scenario.',
    cta: 'Get a 12-hour pass',
    href: HUB_URL
  }
];

const FACTS = [
  { value: '5', label: 'hands-on workbenches' },
  { value: '3', label: 'cloud and identity platforms' },
  { value: '12 h', label: 'pass, then removed automatically' }
];

const PASS_STEPS = [
  { title: '1. Sign up.', text: 'Email one-time code, nothing else collected.' },
  { title: '2. Get access.', text: 'Valid for 12 hours, then removed.' },
  { title: '3. Launch.', text: 'Go straight to the workbench you picked.' }
];

const MAP_POINTS: Record<WorkbenchId, { x: number; y: number }> = {
  'agent-federated-identity': { x: 20, y: 16 },
  'workforce-identity': { x: 80, y: 16 },
  'devsecops-supply-chain': { x: 20, y: 80 },
  'sase-data-secops': { x: 80, y: 80 },
  'agentic-ai': { x: 50, y: 88 }
};

const DiagramView: React.FC<{ diagram: Diagram }> = ({ diagram }) => (
  <div className="ld-diagram">
    {diagram.columns.map((col) => (
      <div key={col.label} className="ld-col">
        <div className="ld-col-label">{col.label}</div>
        {col.nodes.map((node) => (
          <div key={node.name} className={`ld-node${node.external ? ' is-external' : ''}`}>
            <span>{node.name}</span>
            {node.detail && <small>{node.detail}</small>}
          </div>
        ))}
      </div>
    ))}
  </div>
);

export const NewHomePage: React.FC = () => {
  const [selected, setSelected] = useState<WorkbenchId>(WORKBENCH_CATALOG[0].id);
  const [view, setView] = useState<'workbench' | 'platform'>('workbench');

  const rooms = (group: WorkbenchCopy['group']) =>
    WORKBENCH_CATALOG.filter((w) => WORKBENCH_COPY[w.id].group === group);
  const ordered = [...rooms('identity'), ...rooms('operations')];

  const pick = (id: WorkbenchId) => {
    setSelected(id);
    setView('workbench');
  };

  const diagram = view === 'workbench' ? WORKBENCH_DIAGRAMS[selected] : PLATFORM_DIAGRAM;
  const selectedTitle = WORKBENCH_CATALOG.find((w) => w.id === selected)!.title;

  return (
    <div className="ld-page">
      <header className="ld-header">
        <div className="ld-header-inner">
          <a className="ld-brand" href="/">
            <span className="ld-brand-mark">0T</span>
            <span>0trust.dev</span>
          </a>
          <nav className="ld-nav" aria-label="Primary">
            <a href="#workbenches">Workbenches</a>
            <a href="#architecture">Architecture</a>
            <a href="#overview">Overview</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub <ExternalLink size={13} aria-hidden="true" />
            </a>
          </nav>
          <a className="ld-header-link" href={HUB_URL}>
            Launch with my pass
          </a>
          <a className="ld-btn ld-btn-solid" href={HUB_URL}>
            Get 12-hour pass
          </a>
        </div>
      </header>

      <main>
        <section className="ld-hero">
          <div className="ld-hero-copy">
            <h1>Zero Trust security, demonstrated in working systems</h1>
            <p>
              Five hands-on scenarios, running on real cloud services. Browse and preview freely. A
              12-hour pass is needed only to launch.
            </p>
            <div className="ld-actions">
              <a className="ld-btn ld-btn-solid ld-btn-lg" href="#workbenches">
                Try a workbench
              </a>
              <a className="ld-btn ld-btn-outline ld-btn-lg" href="#architecture">
                See the architecture
              </a>
            </div>
            <div className="ld-note">Free. Email code sign-up. The pass is removed after 12 hours.</div>
          </div>
          <div className="ld-hero-map" role="group" aria-label="The five workbenches">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <g stroke="var(--ld-border-strong)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" fill="none">
                {ordered.map((w) => (
                  <path key={w.id} d={`M50 50 L${MAP_POINTS[w.id].x} ${MAP_POINTS[w.id].y}`} vectorEffect="non-scaling-stroke" strokeWidth="2" />
                ))}
              </g>
            </svg>
            <div className="ld-map-center">Platform</div>
            {ordered.map((w) => (
              <a
                key={w.id}
                className="ld-map-node"
                style={{ left: `${MAP_POINTS[w.id].x}%`, top: `${MAP_POINTS[w.id].y}%` }}
                href="#workbenches"
                onClick={() => pick(w.id)}
              >
                {w.shortTitle}
              </a>
            ))}
          </div>
        </section>

        <section className="ld-paths-wrap" aria-label="Where to start">
          <div className="ld-paths">
            {PATHS.map((p) => (
              <a key={p.title} className="ld-path" href={p.href}>
                <span className="ld-path-title">{p.title}</span>
                <span className="ld-path-text">{p.text}</span>
                <span className="ld-path-cta">
                  {p.cta} <ArrowRight size={16} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="ld-band" id="workbenches" aria-labelledby="wb-title">
          <div className="ld-inner">
            <h2 id="wb-title">Workbenches and architecture</h2>
            <p className="ld-lead">Pick a workbench to preview it. The diagram shows what runs behind it.</p>
            <div className="ld-wb-grid" id="architecture">
              <div className="ld-acc">
                {ordered.map((w) => {
                  const open = view === 'workbench' && w.id === selected;
                  const c = WORKBENCH_COPY[w.id];
                  return (
                    <div key={w.id} className={`ld-acc-item${open ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="ld-acc-head"
                        aria-expanded={open}
                        onClick={() => pick(w.id)}
                      >
                        <span className="ld-acc-num">{ordered.indexOf(w) + 1}</span>
                        <span className="ld-acc-title">
                          <strong>{w.shortTitle}</strong>
                          <span>{c.roles}</span>
                        </span>
                        <span aria-hidden="true">{open ? '−' : '+'}</span>
                      </button>
                      {open && (
                        <div className="ld-acc-body">
                          <p>{c.brief}</p>
                          <div className="ld-roles">
                            <div>
                              <span>You start as</span>
                              <strong>{c.operator}</strong>
                            </div>
                            <div>
                              <span>You defend as</span>
                              <strong>{c.defender}</strong>
                            </div>
                          </div>
                          <ul className="ld-missions">
                            {c.missions.map((m) => (
                              <li key={m}>{m}</li>
                            ))}
                          </ul>
                          <a className="ld-btn ld-btn-solid ld-btn-block" href={HUB_URL}>
                            Get 12-hour pass to launch
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="ld-diagram-card" aria-live="polite">
                <div className="ld-diagram-head">
                  <h3>
                    {view === 'workbench' ? `${selectedTitle}: what runs behind it` : 'The platform behind every workbench'}
                  </h3>
                  <div className="ld-toggle" role="group" aria-label="Diagram scope">
                    <button type="button" aria-pressed={view === 'workbench'} onClick={() => setView('workbench')}>
                      This workbench
                    </button>
                    <button type="button" aria-pressed={view === 'platform'} onClick={() => setView('platform')}>
                      Whole platform
                    </button>
                  </div>
                </div>
                <p className="ld-diagram-summary">{diagram.summary}</p>
                <DiagramView diagram={diagram} />
                <p className="ld-note">
                  Read left to right: a request enters at the browser and edge, runs in the application,
                  and uses cloud services. Dashed boxes are external services.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="ld-inner ld-overview" id="overview" aria-labelledby="overview-title">
          <div className="ld-overview-copy">
            <h2 id="overview-title">Overview</h2>
            <p>
              An AI agent that holds a person’s credentials can reach everything that person can. These
              workbenches show the controls that prevent it: scoped, short-lived identity, human approval
              for risky steps, and a signed audit trail mapped to ISO 27001 and SOX. Each runs on real
              cloud services, and you can play both the operator and the defender.
            </p>
            <a className="ld-link" href={ARCHITECTURE_URL} target="_blank" rel="noopener noreferrer">
              Read the architecture <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="ld-facts">
            {FACTS.map((f) => (
              <div key={f.label} className="ld-fact">
                <strong>{f.value}</strong>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="ld-pass" aria-labelledby="pass-title">
          <div className="ld-inner ld-pass-inner">
            <div>
              <h2 id="pass-title">Get a 12-hour pass</h2>
              <p>
                {PASS_STEPS.map((st) => st.title + ' ' + st.text).join('  ')}
              </p>
            </div>
            <a className="ld-btn ld-btn-accent ld-btn-lg" href={HUB_URL}>
              Get 12-hour pass
            </a>
          </div>
        </section>
      </main>

      <footer className="ld-footer">
        <span>0trust.dev · Personal Zero Trust architecture showcase</span>
        <span>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </span>
      </footer>
    </div>
  );
};
