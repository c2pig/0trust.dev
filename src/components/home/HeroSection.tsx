import React from 'react';
import { ArrowRight } from 'lucide-react';

export interface HeroSectionProps {
  onLaunchExperience: () => void;
  onScrollToOutcomes: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onLaunchExperience,
  onScrollToOutcomes
}) => {
  return (
    <section className="hero-card" aria-labelledby="hero-heading">
      <div>
        <div className="hero-eyebrow">AI SECURITY ARCHITECTURE &amp; INTERACTIVE LAB</div>
        <h1 id="hero-heading" className="hero-title">
          Safe AI Agents for Enterprise Business
        </h1>
        <p className="hero-lead">
          AI agents need access to company systems to be useful—but without guardrails, one error
          can leak customer data or trigger unauthorized spending. Explore how Zero Trust controls
          protect every step of an enterprise AI workflow.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-emerald"
            onClick={onLaunchExperience}
            style={{ padding: '11px 20px', fontSize: '14px' }}
          >
            <span>Try Live Interactive Lab</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn"
            onClick={onScrollToOutcomes}
            style={{ padding: '11px 18px', fontSize: '13.5px', backgroundColor: '#f8fafc' }}
          >
            See Business Outcomes
          </button>
        </div>
      </div>

      {/* Right Side: Simple 3-Step Visual Story */}
      <div className="hero-tour-box">
        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
          How Every AI Action Is Protected
        </div>

        <div className="tour-step">
          <span
            className="tour-step-num"
            style={{ backgroundColor: '#dbeafe', color: '#1d4ed8' }}
          >
            1
          </span>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Verify Who Is Asking
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              AI gets a temporary pass—never the user&apos;s password
            </div>
          </div>
        </div>

        <div className="tour-step">
          <span
            className="tour-step-num"
            style={{ backgroundColor: '#fef3c7', color: '#b45309' }}
          >
            2
          </span>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Enforce Company Rules
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Sensitive data is masked &amp; risky actions are flagged
            </div>
          </div>
        </div>

        <div className="tour-step">
          <span
            className="tour-step-num"
            style={{ backgroundColor: '#d1fae5', color: '#047857' }}
          >
            3
          </span>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              Require Human Approval
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              AI recommends actions; a human manager signs off
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
