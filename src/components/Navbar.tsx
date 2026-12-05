import React from 'react';
import { AppRoute } from '../types';

export interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeRoute, onNavigate }) => {
  const scrollToOutcomes = () => {
    if (activeRoute !== 'home') {
      onNavigate('home');
      setTimeout(() => {
        document.getElementById('business-outcomes')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('business-outcomes')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="navbar" role="banner">
      <button
        type="button"
        className="navbar-brand"
        onClick={() => onNavigate('home')}
        title="Return to 0trust.dev Overview"
      >
        <span className="brand-mark">0T</span>
        <span className="brand-title">0trust.dev</span>
        <span className="brand-subtitle">Zero Trust AI Architecture</span>
      </button>

      <nav className="navbar-actions" aria-label="Primary Navigation">
        <button
          type="button"
          className={`nav-link ${activeRoute === 'home' ? 'active' : ''}`}
          onClick={() => {
            onNavigate('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          Overview
        </button>

        <button
          type="button"
          className={`nav-link ${activeRoute === 'campus' ? 'active' : ''}`}
          onClick={() => onNavigate('campus')}
        >
          Zero Trust Campus
        </button>

        <button
          type="button"
          className="nav-pill-live"
          onClick={() => onNavigate('agentic-transaction')}
        >
          <span className="nav-dot" aria-hidden="true" />
          <span>Try Live Lab</span>
        </button>

        <button
          type="button"
          className={`nav-link ${activeRoute === 'observability' ? 'active' : ''}`}
          onClick={() => onNavigate('observability')}
        >
          Observability
        </button>

        <button
          type="button"
          className={`nav-link ${activeRoute === 'design-system' ? 'active' : ''}`}
          onClick={() => onNavigate('design-system')}
        >
          Design System
        </button>

        <button
          type="button"
          className="nav-link"
          onClick={scrollToOutcomes}
        >
          Business Outcomes
        </button>

        <a
          href="https://github.com/c2pig/0trust.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="nav-link"
          title="View 0trust.dev on GitHub"
        >
          <span>GitHub</span>
          <span aria-hidden="true">↗</span>
        </a>
      </nav>
    </header>
  );
};
