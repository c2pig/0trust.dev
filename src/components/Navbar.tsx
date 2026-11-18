import React from 'react';
import { AppRoute } from '../types';

export interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenInfraModal: () => void;
  lastResetUtc: string;
  nextResetUtc: string;
  onResetNow: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeRoute,
  onNavigate,
  onOpenInfraModal,
  lastResetUtc,
  nextResetUtc,
  onResetNow
}) => {
  return (
    <header className="navbar" role="banner">
      <div
        className="navbar-brand"
        onClick={() => onNavigate('home')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigate('home');
          }
        }}
        title="Return to 0trust.dev Master Portfolio Hub (/)"
      >
        <span className="brand-mark">0T</span>
        <span className="brand-title">0trust.dev</span>
        <span className="brand-subtitle">Enterprise Zero Trust AI &amp; Cloud Security</span>
      </div>

      <nav className="navbar-actions" aria-label="Primary Navigation">
        <button
          type="button"
          className={`btn ${activeRoute === 'home' ? 'btn-primary' : ''}`}
          onClick={() => onNavigate('home')}
        >
          Portfolio Hub (/)
        </button>

        <button
          type="button"
          className={`btn ${activeRoute === 'agentic-transaction' ? 'btn-emerald' : ''}`}
          onClick={() => onNavigate('agentic-transaction')}
        >
          <span>Value Stream 1: Agentic Transaction (/agentic-transaction)</span>
          <span
            className="badge badge-emerald"
            style={
              activeRoute === 'agentic-transaction'
                ? {
                    backgroundColor: 'rgba(3, 20, 13, 0.78)',
                    borderColor: 'rgba(3, 20, 13, 0.9)',
                    color: '#6ee7b7'
                  }
                : undefined
            }
          >
            LIVE PLAYGROUND
          </span>
        </button>

        <button
          type="button"
          className="btn"
          onClick={onOpenInfraModal}
          title="Inspect Layer 0–2 Terraform HCL contracts, export-env.sh, and $0/mo guardrails"
        >
          Operating Model &amp; IaC Contract
        </button>

        <button
          type="button"
          className="btn btn-amber"
          onClick={onResetNow}
          title={`Next auto-reset: Sunday 00:00 UTC (${nextResetUtc}) | Last reset: ${lastResetUtc}`}
        >
          ↺ Weekly State Reset
        </button>

        <a
          href="https://github.com/c2pig/0trust.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="btn"
          title="View 0trust.dev source repository on GitHub"
        >
          <span>GitHub</span>
          <span className="mono" aria-hidden="true">↗</span>
        </a>
      </nav>
    </header>
  );
};
