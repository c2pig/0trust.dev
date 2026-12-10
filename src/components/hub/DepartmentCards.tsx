import React from 'react';
import { WORKBENCH_CATALOG, type WorkbenchId } from '../../contracts/workbenchCatalog';
import { HUB_CONTENT, type HubContent } from '../../contracts/hubContent';
import { LAB_ORIGIN } from './HubChrome';

const routeFor = (id: WorkbenchId): string =>
  WORKBENCH_CATALOG.find((w) => w.id === id)?.routePath ?? `/${id}`;

export const deptAnchorId = (id: WorkbenchId): string => `dept-${id}`;

const Tags: React.FC<{ tags: string[] }> = ({ tags }) => (
  <ul className="hub-tags" aria-label="Security patterns">
    {tags.map((t) => (
      <li key={t} className="hub-tag">
        {t}
      </li>
    ))}
  </ul>
);

const Flow: React.FC<{ steps: string[] }> = ({ steps }) => (
  <div className="hub-flow">
    <span className="hub-eyebrow">Flow</span>
    <ol>
      {steps.map((s, i) => (
        <li key={s}>
          <b>{i + 1}</b>
          <span>{s}</span>
        </li>
      ))}
    </ol>
  </div>
);

/** 0trust.dev: why it matters, in one sentence. */
export const HomeDepartmentCard: React.FC<{ id: WorkbenchId }> = ({ id }) => {
  const c: HubContent = HUB_CONTENT[id];
  return (
    <article className="hub-card">
      <span className="hub-ribbon">{c.department}</span>
      {c.firstPick && <span className="hub-first">Good first pick</span>}
      <h3>{c.title}</h3>
      <Tags tags={c.tags.slice(0, 3)} />
      <p className="hub-one">{c.summary}</p>
      <div className="hub-card-foot">
        <a href={`${LAB_ORIGIN}/#${id}`}>Try it hands-on →</a>
      </div>
    </article>
  );
};

export interface LabDepartmentCardProps {
  id: WorkbenchId;
  onOpenDiagram: (id: WorkbenchId) => void;
}

/** lab.0trust.dev: how it works and how to start. */
export const LabDepartmentCard: React.FC<LabDepartmentCardProps> = ({ id, onOpenDiagram }) => {
  const c: HubContent = HUB_CONTENT[id];
  return (
    <article className="hub-card hub-dept" id={deptAnchorId(id)}>
      <span className="hub-ribbon">{c.department}</span>
      <div className="hub-dept-head">
        <h3>{c.title}</h3>
        <span className="hub-meta">
          {c.roles.length} roles to play · about {c.minutes} min to complete
        </span>
      </div>
      <p className="hub-goal">{c.goal}</p>
      <div className="hub-cols">
        <div>
          <h4 className="hub-eyebrow">What you will do</h4>
          <ol className="hub-do">
            {c.steps.map((s, i) => (
              <li key={s}>
                <b>{i + 1}</b>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h4 className="hub-eyebrow">You play</h4>
          <ul className="hub-roles">
            {c.roles.map((r) => (
              <li key={r}>
                <i aria-hidden="true">{r.slice(0, 1)}</i>
                {r}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Flow steps={c.flow} />
      <details className="hub-engineers">
        <summary>For engineers</summary>
        <p>{c.forEngineers}</p>
      </details>
      <div className="hub-card-foot">
        <a className="hub-btn hub-btn-dark" href={routeFor(id)}>
          Launch
        </a>
        <button type="button" className="hub-btn" onClick={() => onOpenDiagram(id)}>
          Architecture diagram
        </button>
      </div>
    </article>
  );
};
