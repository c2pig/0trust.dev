import React, { useCallback, useId, useRef, useState } from 'react';
import { WORKBENCH_CATALOG, type WorkbenchId } from '../../contracts/workbenchCatalog';
import { HUB_CONTENT, HUB_TRACKS, type HubContent } from '../../contracts/hubContent';
import { LAB_ORIGIN } from './HubChrome';
import { DepartmentIcon } from './DepartmentIcon';

const routeFor = (id: WorkbenchId): string =>
  WORKBENCH_CATALOG.find((w) => w.id === id)?.routePath ?? `/${id}`;

export const deptAnchorId = (id: WorkbenchId): string => `dept-${id}`;

const trackOf = (id: WorkbenchId): string =>
  HUB_TRACKS.find((t) => t.workbenchIds.includes(id))?.title ?? '';

const Tags: React.FC<{ tags: string[] }> = ({ tags }) => (
  <ul className="hub-tags" aria-label="Security patterns">
    {tags.map((t) => (
      <li key={t} className="hub-tag">
        {t}
      </li>
    ))}
  </ul>
);

type Focus = { kind: 'step' | 'role'; i: number } | { kind: 'roles' } | null;

/** Right side of a home slide: the flow, the roles, and a fixed-height explanation panel. */
const SlideSide: React.FC<{ c: HubContent; active: boolean }> = ({ c, active }) => {
  const panelId = useId();
  const [focus, setFocus] = useState<Focus>(null);
  const tab = active ? 0 : -1;
  const on = (f: Focus) => ({
    onMouseEnter: () => setFocus(f),
    onFocus: () => setFocus(f),
    onClick: () => setFocus(f)
  });
  const is = (kind: 'step' | 'role', i: number): boolean =>
    focus !== null && focus.kind === kind && 'i' in focus && focus.i === i;

  const actingRole = focus?.kind === 'step' ? c.flowRole[focus.i] : focus?.kind === 'role' ? focus.i : -1;

  let title = 'Tap or hover to explore';
  let body = 'Point at, tap or tab to a step to see what happens in it, or a role to see who you play.';
  if (focus?.kind === 'step') {
    title = `Step ${focus.i + 1}: ${c.flow[focus.i]}`;
    body = c.flowExplain[focus.i];
  } else if (focus?.kind === 'role') {
    title = `Your role: ${c.roles[focus.i]}`;
    body = c.roleExplain[focus.i];
  } else if (focus?.kind === 'roles') {
    title = 'You play more than one role';
    body = c.rolesIntro;
  }

  return (
    <div
      className="hub-slide-side"
      onMouseLeave={() => setFocus(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setFocus(null);
      }}
    >
      <span className="hub-eyebrow">How it flows</span>
      <ol className="hub-steps">
        {c.flow.map((f, i) => (
          <li key={f}>
            <button
              type="button"
              className="hub-step"
              data-on={is('step', i)}
              aria-describedby={panelId}
              tabIndex={tab}
              {...on({ kind: 'step', i })}
            >
              <b>{i + 1}</b>
              <span>{f}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="hub-slide-roles" onMouseEnter={() => setFocus({ kind: 'roles' })}>
        <span className="hub-avatars">
          {c.roles.map((r, i) => (
            <button
              key={r}
              type="button"
              className="hub-avatar"
              data-on={actingRole === i}
              aria-label={`Role: ${r}`}
              aria-describedby={panelId}
              tabIndex={tab}
              {...on({ kind: 'role', i })}
            >
              {r.slice(0, 1)}
            </button>
          ))}
        </span>
        <button
          type="button"
          className="hub-roles-line"
          aria-describedby={panelId}
          tabIndex={tab}
          {...on({ kind: 'roles' })}
        >
          You play: {actingRole >= 0 ? c.roles[actingRole] : c.roles.join(', ')}
        </button>
      </div>
      <div className="hub-explain" id={panelId} role="status" aria-live="polite" data-idle={focus === null}>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
    </div>
  );
};

/** Home slide: one department, large, with its flow on the right. */
const HomeSlide: React.FC<{ id: WorkbenchId; index: number; total: number; active: boolean }> = ({
  id,
  index,
  total,
  active
}) => {
  const c: HubContent = HUB_CONTENT[id];
  return (
    <article
      className="hub-slide"
      id={`home-${id}`}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}: ${c.department}`}
      aria-hidden={!active}
    >
      <div className="hub-slide-main">
        <div className="hub-slide-head">
          <DepartmentIcon id={id} large />
          <div>
            <div className="hub-dept-name">{c.department}</div>
            <div className="hub-dept-track">{trackOf(id)}</div>
          </div>
        </div>
        <h3>{c.title}</h3>
        <p className="hub-slide-sum">{c.summary}</p>
        <Tags tags={c.tags.slice(0, 3)} />
        <div className="hub-slide-cta">
          <a className="hub-btn hub-btn-dark" href={`${LAB_ORIGIN}/#${id}`} tabIndex={active ? 0 : -1}>
            See it in the lab →
          </a>
          <span className="hub-slide-meta">
            <b>{c.roles.length}</b> roles · <b>{c.minutes}</b> min
          </span>
        </div>
      </div>
      <SlideSide c={c} active={active} />
    </article>
  );
};

/** Home: all departments as one big card at a time. */
export const DepartmentCarousel: React.FC<{ ids: WorkbenchId[] }> = ({ ids }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const last = ids.length - 1;

  const go = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(last, i));
      const el = scroller.current;
      if (!el) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollTo({ left: n * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
      setCur(n);
    },
    [last]
  );

  const onScroll = (): void => {
    const el = scroller.current;
    if (!el || !el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== cur) setCur(i);
  };

  const onKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  };

  return (
    <section
      className="hub-glance"
      id="departments"
      aria-roledescription="carousel"
      aria-labelledby="hub-glance-title"
      onKeyDown={onKeyDown}
    >
      <div className="hub-glance-head">
        <div>
          <h2 id="hub-glance-title">The company at a glance</h2>
          <p>{ids.length} departments. Slide through, then open one in the lab.</p>
        </div>
        <div className="hub-arrows">
          <button type="button" aria-label="Previous department" disabled={cur === 0} onClick={() => go(cur - 1)}>
            ←
          </button>
          <button type="button" aria-label="Next department" disabled={cur === last} onClick={() => go(cur + 1)}>
            →
          </button>
        </div>
      </div>
      <div className="hub-scroller" ref={scroller} onScroll={onScroll} aria-live="polite">
        {ids.map((id, i) => (
          <HomeSlide key={id} id={id} index={i} total={ids.length} active={i === cur} />
        ))}
      </div>
      <div className="hub-tabs" role="group" aria-label="Choose a department">
        {ids.map((id, i) => (
          <button key={id} type="button" aria-current={i === cur} onClick={() => go(i)}>
            {HUB_CONTENT[id].department}
          </button>
        ))}
      </div>
    </section>
  );
};

export interface LabDepartmentCardProps {
  id: WorkbenchId;
  onOpenDiagram: (id: WorkbenchId) => void;
}

/** lab.0trust.dev: compact card. Steps and engineer notes open in place. */
export const LabDepartmentCard: React.FC<LabDepartmentCardProps> = ({ id, onOpenDiagram }) => {
  const c: HubContent = HUB_CONTENT[id];
  return (
    <article className="hub-card" id={deptAnchorId(id)}>
      <div className="hub-card-band" aria-hidden="true" />
      <div className="hub-card-head">
        <DepartmentIcon id={id} />
        <span className="hub-dept-name">{c.department}</span>
        <span className="hub-card-meta">
          {c.roles.length} roles
          <br />
          {c.minutes} min
        </span>
      </div>
      <div className="hub-card-body">
        <h3>{c.title}</h3>
        <p className="hub-goal">{c.goal}</p>
        <ol className="hub-mini" aria-label="Flow">
          {c.flowShort.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ol>
        <details>
          <summary>What you will do</summary>
          <ol className="hub-do">
            {c.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </details>
        <details>
          <summary>For engineers</summary>
          <p>{c.forEngineers}</p>
        </details>
      </div>
      <div className="hub-card-foot">
        <a className="hub-btn hub-btn-dark hub-btn-sm" href={routeFor(id)}>
          Launch
        </a>
        <button type="button" className="hub-btn hub-btn-sm" onClick={() => onOpenDiagram(id)}>
          Architecture diagram
        </button>
      </div>
    </article>
  );
};

/** One track as a shelf row: the track name on the left, its cards side by side. */
export const TrackShelf: React.FC<{
  letter: string;
  title: string;
  blurb: string;
  ids: WorkbenchId[];
  onOpenDiagram: (id: WorkbenchId) => void;
}> = ({ letter, title, blurb, ids, onOpenDiagram }) => (
  <section className="hub-shelf" aria-label={title}>
    <div className="hub-spine">
      <span className="hub-eyebrow">Track {letter}</span>
      <h2>{title}</h2>
      <p>{blurb}</p>
      <span className="hub-count">
        {ids.length} department{ids.length > 1 ? 's' : ''}
      </span>
    </div>
    <div>
      <div className="hub-row">
        {ids.map((id) => (
          <LabDepartmentCard key={id} id={id} onOpenDiagram={onOpenDiagram} />
        ))}
      </div>
      <div className="hub-plank" aria-hidden="true" />
    </div>
  </section>
);
