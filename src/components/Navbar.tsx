import React from 'react';
import { AppRoute } from '../types';

export interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenContact?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeRoute, onNavigate, onOpenContact }) => {
  return (
    <header className="site-navbar" role="banner">
      <div className="site-navbar-inner">
        <button
          type="button"
          className="site-brand"
          onClick={() => {
            onNavigate('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          title="Return to 0trust.dev"
        >
          <span className="site-brand-mark">0T</span>
          <span className="site-brand-name">0trust.dev</span>
        </button>

        <nav className="site-nav-links" aria-label="Primary Navigation">
          <button
            type="button"
            className={`site-nav-link ${activeRoute === 'home' || activeRoute === 'campus' ? 'active' : ''}`}
            onClick={() => onNavigate('campus')}
          >
            Labs
          </button>

          <button
            type="button"
            className={`site-nav-link ${activeRoute === 'observability' ? 'active' : ''}`}
            onClick={() => onNavigate('observability')}
          >
            Observability
          </button>

          <a
            href="https://github.com/c2pig/0trust.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="site-nav-link"
            title="View 0trust.dev on GitHub"
          >
            <span>GitHub</span>
            <span className="site-nav-ext" aria-hidden="true">↗</span>
          </a>

          {onOpenContact && (
            <button
              type="button"
              className="site-nav-contact"
              onClick={onOpenContact}
            >
              Contact
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
