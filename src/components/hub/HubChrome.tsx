import React from 'react';
import { LAB_HOSTS } from '../../contracts/hosts';

export const HUB_ORIGIN = 'https://0trust.dev';
export const LAB_ORIGIN = `https://${LAB_HOSTS.lab}`;
export const GITHUB_URL = 'https://github.com/c2pig/0trust.dev';

export interface PassBadgeProps {
  /** First letter of the visitor's name, when signed in. */
  initial?: string | null;
}

/** Employee badge shown in the header of both sites once a visitor holds a pass. */
export const PassBadge: React.FC<PassBadgeProps> = ({ initial }) => (
  <span className="hub-badge" title="Your 12-hour pass is active">
    <i aria-hidden="true">{(initial ?? 'G').slice(0, 1).toUpperCase()}</i>
    <span>Guest employee</span>
    <b>12-hour pass</b>
  </span>
);

export interface HubHeaderProps {
  variant: 'home' | 'lab';
  /** Lab only: true once Cloudflare Access has verified a pass. */
  signedIn?: boolean;
  initial?: string | null;
}

export const HubHeader: React.FC<HubHeaderProps> = ({ variant, signedIn, initial }) => (
  <header className="hub-header" role="banner">
    <div className="hub-header-inner">
      <a className="hub-logo" href={variant === 'home' ? '/' : HUB_ORIGIN}>
        <i aria-hidden="true">0T</i>
        <span>0trust.dev</span>
        {variant === 'lab' && <span className="hub-logo-sub">/ Departments</span>}
      </a>
      <nav className="hub-nav" aria-label="Primary">
        {variant === 'home' ? (
          <>
            <a href="#departments">Departments</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
            <a className="hub-btn hub-btn-sm" href={`${LAB_ORIGIN}/`}>
              Get your 12-hour pass
            </a>
          </>
        ) : (
          <>
            <a href={HUB_ORIGIN}>Home</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
            {signedIn ? (
              <PassBadge initial={initial} />
            ) : (
              <span className="hub-badge hub-badge-idle">Free 12-hour pass on launch</span>
            )}
          </>
        )}
      </nav>
    </div>
  </header>
);

export interface HubFooterProps {
  note: string;
  onOpenContact?: () => void;
}

export const HubFooter: React.FC<HubFooterProps> = ({ note, onOpenContact }) => (
  <footer className="hub-footer">
    <span>{note}</span>
    <span>
      <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
        GitHub ↗
      </a>
      {onOpenContact && (
        <>
          {' · '}
          <button type="button" className="hub-link" onClick={onOpenContact}>
            Contact
          </button>
        </>
      )}
    </span>
  </footer>
);

export interface StripItem {
  badge: string;
  title: string;
  text: string;
}

export const HubStrip: React.FC<{ label: string; items: StripItem[] }> = ({ label, items }) => (
  <ul className="hub-strip" aria-label={label}>
    {items.map((item) => (
      <li key={item.title}>
        <span className="hub-strip-badge">{item.badge}</span>
        <div>
          <strong>{item.title}</strong>
          <span>{item.text}</span>
        </div>
      </li>
    ))}
  </ul>
);
