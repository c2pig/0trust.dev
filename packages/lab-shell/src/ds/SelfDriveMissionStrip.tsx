import React, { useState } from 'react';
import { Check, ChevronDown, Crosshair } from 'lucide-react';
import { StatusBadge } from './StatusBadge.js';

export interface SelfDriveMissionStep {
  id: string;
  label: string;
  who: string;
  where: string;
}

export interface SelfDriveMission<S extends SelfDriveMissionStep = SelfDriveMissionStep> {
  id: string;
  name: string;
  title: string;
  steps: S[];
}

export interface SelfDriveMissionStripProps<S extends SelfDriveMissionStep = SelfDriveMissionStep> {
  missions: ReadonlyArray<SelfDriveMission<S>>;
  earned: ReadonlySet<string>;
  onLocateStep?: (step: S) => void;
  id?: string;
}

/**
 * Compact mission progress strip for Self-drive mode.
 * Uses StatusBadge + tabular step counts and opens an aligned SurfaceCard-style step checklist.
 */
export function SelfDriveMissionStrip<S extends SelfDriveMissionStep = SelfDriveMissionStep>({
  missions,
  earned,
  onLocateStep,
  id = 'tour-missions'
}: SelfDriveMissionStripProps<S>): React.ReactElement {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = missions.find((m) => m.id === openId) ?? null;

  return (
    <div className="wb-container">
      <div className="wb-mission-strip" id={id}>
        {missions.map((m) => {
          const doneCount = m.steps.filter((s) => earned.has(s.id)).length;
          const totalCount = m.steps.length;
          const done = totalCount > 0 && doneCount === totalCount;
          const isOpen = openId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              className={`wb-mission-card ${done ? 'is-done' : ''} ${isOpen ? 'is-open' : ''}`.trim()}
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : m.id)}
            >
              <div className="wb-mission-card-head">
                <span className="wb-mission-card-name">{m.name}</span>
                <span className="wb-mission-card-status">
                  <StatusBadge tone={done ? 'allowed' : 'neutral'} size="sm" mono={!done}>
                    {done ? 'Verified' : `${doneCount}/${totalCount}`}
                  </StatusBadge>
                  <ChevronDown
                    size={14}
                    className={`wb-mission-chevron ${isOpen ? 'is-open' : ''}`}
                    aria-hidden="true"
                  />
                </span>
              </div>
              <span className="wb-mission-bars" aria-hidden="true">
                {m.steps.map((s) => (
                  <span key={s.id} className={earned.has(s.id) ? 'is-on' : ''} />
                ))}
              </span>
            </button>
          );
        })}
        {open && (
          <div className="wb-mission-detail" role="region" aria-label={open.title}>
            <div className="wb-mission-detail-head">
              <strong className="wb-mission-detail-title">{open.title}</strong>
              <StatusBadge tone={open.steps.every((s) => earned.has(s.id)) ? 'allowed' : 'neutral'} size="sm" mono>
                {open.steps.filter((s) => earned.has(s.id)).length}/{open.steps.length} complete
              </StatusBadge>
            </div>
            <ul className="wb-mission-step-list">
              {open.steps.map((s) => {
                const isDone = earned.has(s.id);
                return (
                  <li key={s.id} className={`wb-mission-step-item ${isDone ? 'is-done' : ''}`}>
                    <span className={`wb-mission-step-dot ${isDone ? 'is-done' : ''}`} aria-hidden="true">
                      {isDone ? <Check size={12} /> : null}
                    </span>
                    <span className="wb-mission-step-text">
                      <span className="wb-mission-step-label">{s.label}</span>
                      <span className="wb-mission-step-meta">
                        {s.who} · {s.where}
                      </span>
                    </span>
                    {onLocateStep && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onLocateStep(s)}
                      >
                        <Crosshair size={12} />
                        <span>Highlight</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
