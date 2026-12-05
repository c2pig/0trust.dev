import React from 'react';

export interface HomeFooterProps {
  onOpenContact: () => void;
}

export const HomeFooter: React.FC<HomeFooterProps> = ({ onOpenContact }) => {
  return (
    <footer className="home-footer">
      <div>
        <span className="home-footer-brand">0trust.dev</span>
        <span className="home-footer-sep" aria-hidden="true">·</span>
        <span>Personal Zero Trust architecture &amp; interactive lab showcase</span>
      </div>

      <div className="home-footer-links">
        <a
          href="https://github.com/c2pig/0trust.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="home-footer-link"
        >
          GitHub ↗
        </a>
        <button type="button" className="home-footer-link" onClick={onOpenContact}>
          Contact
        </button>
      </div>
    </footer>
  );
};
