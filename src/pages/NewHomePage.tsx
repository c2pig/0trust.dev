import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { WORKBENCH_CATALOG, type WorkbenchId } from '../contracts/workbenchCatalog';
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

// Visitor-facing wording per workbench. Ids, routes and "replaces" chips come from WORKBENCH_CATALOG.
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

interface Slide {
  title: string;
  brief: string;
  nodes: string[];
  linkLabel: string;
  workbench: WorkbenchId;
}

const SLIDES: Slide[] = [
  {
    title: 'Risk: an AI agent acts for a user',
    brief:
      'An agent that holds a user’s credentials can reach every system that user can reach. One poisoned instruction can turn a helpful assistant into a data leak.',
    nodes: ['User', 'AI agent', 'Tools and data', 'Business systems'],
    linkLabel: 'See it in Agentic AI',
    workbench: 'agentic-ai'
  },
  {
    title: 'Control: scoped identity and human approval',
    brief:
      'The agent receives short-lived, narrow credentials for one task. Risky steps wait for a person, and approvals cannot be reused or edited.',
    nodes: ['Agent identity', 'Token broker', 'Policy gate', 'Human approval'],
    linkLabel: 'See it in Agent Federated Identity',
    workbench: 'agent-federated-identity'
  },
  {
    title: 'Evidence: a signed audit trail',
    brief:
      'Every decision is written to an append-only, signed ledger. An auditor can verify what happened and map it to ISO 27001 and SOX controls.',
    nodes: ['Decision', 'Signed ledger', 'Evidence export', 'Control mapping'],
    linkLabel: 'See it in DevSecOps and GRC',
    workbench: 'devsecops-supply-chain'
  },
  {
    title: 'The platform at a glance',
    brief:
      'Five workbenches share one protected edge, one identity layer and one evidence trail, running on real cloud services that scale to zero.',
    nodes: ['Visitor', 'Protected edge', 'Workbench', 'Cloud services'],
    linkLabel: 'Read the architecture',
    workbench: 'agentic-ai'
  }
];

const PATHS = [
  {
    title: 'Browse the workbenches',
    text: 'Preview each scenario without signing in.',
    cta: 'Open the workbench map',
    href: '#workbenches'
  },
  {
    title: 'Read the overview',
    text: 'From business risk to controls to audit evidence, mapped to ISO 27001 and SOX.',
    cta: 'Go to the overview',
    href: '#overview'
  },
  {
    title: 'Run a workbench',
    text: 'Get a 12-hour pass and play both sides of a live scenario.',
    cta: 'Get a 12-hour pass',
    href: HUB_URL
  }
];

const PASS_STEPS = [
  { title: '1. Sign up', text: 'Email one-time code. Nothing else is collected.' },
  { title: '2. Get access', text: 'The pass is valid for 12 hours, then removed automatically.' },
  { title: '3. Launch', text: 'Go straight to the workbench you picked.' }
];

export const NewHomePage: React.FC = () => {
  const [selected, setSelected] = useState<WorkbenchId>(WORKBENCH_CATALOG[0].id);
  const [slideIndex, setSlideIndex] = useState(0);

  const selectedWorkbench = WORKBENCH_CATALOG.find((w) => w.id === selected)!;
  const copy = WORKBENCH_COPY[selected];
  const slide = SLIDES[slideIndex];

  const rooms = (group: WorkbenchCopy['group']) =>
    WORKBENCH_CATALOG.filter((w) => WORKBENCH_COPY[w.id].group === group);

  const heroOrder: WorkbenchId[] = [...rooms('identity'), ...rooms('operations')].map((w) => w.id);

  const selectWorkbench = (id: WorkbenchId) => {
    setSelected(id);
  };

  const openWorkbenchFromSlide = (s: Slide) => {
    if (s.linkLabel === 'Read the architecture') {
      window.open(ARCHITECTURE_URL, '_blank', 'noopener,noreferrer');
      return;
    }
    setSelected(s.workbench);
    document.getElementById('workbenches')?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderRoom = (id: WorkbenchId) => {
    const w = WORKBENCH_CATALOG.find((x) => x.id === id)!;
    const isSelected = id === selected;
    return (
      <button
        key={id}
        type="button"
        className={`ld-room${isSelected ? ' is-selected' : ''}`}
        aria-pressed={isSelected}
        onClick={() => selectWorkbench(id)}
      >
        <span className="ld-room-name">{w.shortTitle}</span>
        <span className="ld-room-roles">{WORKBENCH_COPY[id].roles}</span>
        <span className="ld-room-cta">{isSelected ? 'Showing preview' : 'Preview'}</span>
      </button>
    );
  };

  return (
    <div className="ld-page">
      <header className="ld-header">
        <div className="ld-header-inner">
          <a className="ld-brand" href="/">
            <span className="ld-brand-mark">0T</span>
            <span>0trust.dev</span>
          </a>
          <nav className="ld-nav" aria-label="Primary">
            <a href="#overview">Overview</a>
            <a href="#workbenches">Workbenches</a>
            <a href={ARCHITECTURE_URL} target="_blank" rel="noopener noreferrer">
              Architecture <ExternalLink size={13} aria-hidden="true" />
            </a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub <ExternalLink size={13} aria-hidden="true" />
            </a>
          </nav>
          <a className="ld-btn ld-btn-outline" href={HUB_URL}>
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
              <a className="ld-btn ld-btn-solid" href="#workbenches">
                Explore the workbenches
              </a>
              <a className="ld-btn ld-btn-outline" href="#overview">
                Read the overview
              </a>
            </div>
          </div>
          <div className="ld-hero-map" aria-label="Workbenches at a glance">
            <div className="ld-hero-map-title">Five workbenches</div>
            {(['identity', 'operations'] as const).map((group) => (
              <div key={group} className="ld-hero-group">
                <div className="ld-group-label">
                  {group === 'identity' ? 'Identity and agents' : 'Build, data and operations'}
                </div>
                {rooms(group).map((w) => (
                  <a
                    key={w.id}
                    className="ld-hero-row"
                    href="#workbenches"
                    onClick={() => selectWorkbench(w.id)}
                  >
                    <span className="ld-hero-num">{heroOrder.indexOf(w.id) + 1}</span>
                    <span className="ld-hero-row-text">
                      <span className="ld-room-name">{w.shortTitle}</span>
                      <span className="ld-room-roles">{WORKBENCH_COPY[w.id].roles}</span>
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </a>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="ld-section" aria-labelledby="paths-title">
          <h2 id="paths-title">Where do you want to start?</h2>
          <div className="ld-paths">
            {PATHS.map((p) => (
              <a key={p.title} className="ld-path" href={p.href}>
                <span className="ld-path-title">{p.title}</span>
                <span className="ld-path-text">{p.text}</span>
                <span className="ld-path-cta">
                  {p.cta} <ArrowRight size={14} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="ld-section ld-tint" id="workbenches" aria-labelledby="wb-title">
          <h2 id="wb-title">The workbenches</h2>
          <p className="ld-lead">
            Browse and preview freely. A 12-hour pass is only needed to launch.
          </p>
          <div className="ld-wb-grid">
            <div className="ld-map">
              <div className="ld-group-label">Identity and agents · 3 workbenches</div>
              <div className="ld-rooms ld-rooms-3">
                {rooms('identity').map((w) => renderRoom(w.id))}
              </div>
              <div className="ld-group-label">Build, data and operations · 2 workbenches</div>
              <div className="ld-rooms ld-rooms-2">
                {rooms('operations').map((w) => renderRoom(w.id))}
              </div>
              <p className="ld-note">Each preview lists the earlier labs it replaced.</p>
            </div>

            <aside className="ld-panel" aria-live="polite" aria-label="Workbench preview">
              <h3>{selectedWorkbench.title}</h3>
              <p className="ld-panel-brief">{copy.brief}</p>
              <div className="ld-roles">
                <div>
                  <span>You start as</span>
                  <strong>{copy.operator}</strong>
                </div>
                <div>
                  <span>You defend as</span>
                  <strong>{copy.defender}</strong>
                </div>
              </div>
              <h4>What you will do</h4>
              <ul className="ld-missions">
                {copy.missions.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <div className="ld-legacy">
                {selectedWorkbench.consolidates.some((c) => c.startsWith('Lab')) ? (
                  <>
                    <span>Replaces:</span>
                    {selectedWorkbench.consolidates.map((c) => (
                      <span key={c} className="ld-legacy-chip">
                        {c}
                      </span>
                    ))}
                  </>
                ) : (
                  <span className="ld-legacy-chip">New workbench, no earlier lab</span>
                )}
              </div>
              <a className="ld-btn ld-btn-solid ld-btn-block" href={HUB_URL}>
                Get 12-hour pass to launch
              </a>
              <p className="ld-note">
                Email one-time code. Valid for 12 hours, then removed automatically.
              </p>
            </aside>
          </div>
        </section>

        <section className="ld-section" id="overview" aria-labelledby="overview-title">
          <h2 id="overview-title">Security overview: from risk to evidence</h2>
          <div className="ld-carousel">
            <button
              type="button"
              className="ld-arrow"
              aria-label="Previous slide"
              onClick={() => setSlideIndex((slideIndex + SLIDES.length - 1) % SLIDES.length)}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div className="ld-slide" aria-live="polite">
              <div className="ld-slide-copy">
                <h3>{slide.title}</h3>
                <p>{slide.brief}</p>
                <button
                  type="button"
                  className="ld-link"
                  onClick={() => openWorkbenchFromSlide(slide)}
                >
                  {slide.linkLabel} <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
              <ol className="ld-flow" aria-label={`Diagram: ${slide.title}`}>
                {slide.nodes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ol>
            </div>
            <button
              type="button"
              className="ld-arrow"
              aria-label="Next slide"
              onClick={() => setSlideIndex((slideIndex + 1) % SLIDES.length)}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="ld-dots">
            {SLIDES.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Go to slide ${i + 1} of ${SLIDES.length}`}
                aria-current={i === slideIndex}
                className={`ld-dot${i === slideIndex ? ' is-active' : ''}`}
                onClick={() => setSlideIndex(i)}
              />
            ))}
            <span className="ld-dots-count">
              {slideIndex + 1} of {SLIDES.length}
            </span>
          </div>
        </section>

        <section className="ld-section ld-tint" aria-labelledby="pass-title">
          <h2 id="pass-title">How the 12-hour pass works</h2>
          <div className="ld-steps">
            {PASS_STEPS.map((s) => (
              <div key={s.title}>
                <strong>{s.title}</strong>
                <p>{s.text}</p>
              </div>
            ))}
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
