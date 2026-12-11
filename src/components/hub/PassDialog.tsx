import React, { useEffect, useRef } from 'react';
import { LAB_ORIGIN } from './HubChrome';

/** Where "Continue" goes. Cloudflare Access asks for sign-in, then the router returns the visitor to the hub. */
export const PASS_LOGIN_URL = `${LAB_ORIGIN}/api/auth/login`;

export interface PassDialogProps {
  open: boolean;
  onClose: () => void;
}

const EXPECTATIONS: { title: string; text: string }[] = [
  {
    title: 'One-time passcode',
    text: 'We email you a code to confirm it is you. No password to create.'
  },
  {
    title: 'Your email stays private',
    text: 'Used only to verify your pass and remove your temporary account. Never for marketing or commercial use, never shared.'
  },
  {
    title: '12 hours, then it ends',
    text: 'One pass opens every department, then your account is removed automatically.'
  },
  {
    title: 'Shared and synthetic',
    text: 'One visitor per department at a time, up to 10 minutes. All data is made up, so please enter nothing real.'
  }
];

/** Disclaimer shown before sign-in. Native dialog gives the focus trap, Esc to close and focus return. */
export const PassDialog: React.FC<PassDialogProps> = ({ open, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      // Start at the heading so a screen reader reads the title first and the list is not scrolled past.
      dlg.querySelector<HTMLElement>('#hub-pass-title')?.focus();
      dlg.scrollTop = 0;
    }
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="hub-dialog hub-pass-dialog"
      aria-labelledby="hub-pass-title"
      aria-describedby="hub-pass-intro"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="hub-pass-dialog-body">
        <h3 id="hub-pass-title" tabIndex={-1}>Before you get your pass</h3>
        <p id="hub-pass-intro" className="hub-pass-intro">
          You will join FinCore, a fictional company, as a guest employee. What to expect:
        </p>
        <ul className="hub-pass-list">
          {EXPECTATIONS.map((item) => (
            <li key={item.title}>
              <b>{item.title}</b>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
        <div className="hub-pass-actions">
          <button type="button" className="hub-btn" onClick={onClose}>
            Cancel
          </button>
          <a className="hub-btn hub-btn-dark" href={PASS_LOGIN_URL}>
            Continue to sign in
          </a>
        </div>
      </div>
    </dialog>
  );
};
