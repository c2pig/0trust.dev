import React from 'react';
import { LAB_HOSTS } from '../../contracts/hosts';
import { firstNameFrom, initialFrom, isPassExpired, timeLeftLabel } from '../../contracts/passIdentity';

export const HUB_ORIGIN = 'https://0trust.dev';
export const LAB_ORIGIN = `https://${LAB_HOSTS.lab}`;
export const GITHUB_URL = 'https://github.com/c2pig/0trust.dev';

export interface PassBadgeProps {
  /** Name from the verified sign-in. Only the first name is shown, never the email. */
  name?: string | null;
  /** Pass expiry (ISO), used for the countdown. */
  expiresAt?: string | null;
  /** Opens the pass dialog when the pass has ended. */
  onGetPass?: () => void;
}

/** Re-render once a minute so the countdown stays honest. */
function useNow(intervalMs = 60_000): number {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Employee badge shown in the header of the lab once a visitor holds a pass. */
export const PassBadge: React.FC<PassBadgeProps> = ({ name, expiresAt, onGetPass }) => {
  const now = useNow();
  const first = firstNameFrom(name);
  if (isPassExpired(expiresAt, now) && onGetPass) {
    return (
      <button type="button" className="hub-badge hub-badge-idle hub-badge-btn" onClick={onGetPass}>
        <span>Your pass has ended</span>
        <b>Get a new pass</b>
      </button>
    );
  }
  const left = timeLeftLabel(expiresAt, now);
  const until = expiresAt ? new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
  return (
    <span
      className="hub-badge"
      title={until ? `Guest employee at FinCore. Your pass is active until ${until}.` : 'Guest employee at FinCore. Your 12-hour pass is active.'}
    >
      <i aria-hidden="true">{initialFrom(name)}</i>
      <span>
        <span className={first ? 'hub-badge-hello' : undefined}>Welcome aboard{first ? ', ' : ''}</span>
        {first && <strong>{first}</strong>}
      </span>
      <b>{left ?? '12-hour pass'}</b>
    </span>
  );
};

export interface HubHeaderProps {
  variant: 'home' | 'lab';
  /** Lab only: true once Cloudflare Access has verified a pass. */
  signedIn?: boolean;
  name?: string | null;
  expiresAt?: string | null;
  /** Opens the pass disclaimer dialog. */
  onGetPass: () => void;
}

export const HubHeader: React.FC<HubHeaderProps> = ({ variant, signedIn, name, expiresAt, onGetPass }) => (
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
            <button type="button" className="hub-btn hub-btn-dark hub-btn-sm" onClick={onGetPass}>
              Get your 12-hour pass
            </button>
          </>
        ) : (
          <>
            <a href={HUB_ORIGIN}>Home</a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
            {signedIn ? (
              <PassBadge name={name} expiresAt={expiresAt} onGetPass={onGetPass} />
            ) : (
              <button type="button" className="hub-badge hub-badge-idle hub-badge-btn" onClick={onGetPass}>
                <span>Free 12-hour pass</span>
                <b>Get yours</b>
              </button>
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
