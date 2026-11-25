import React from 'react';

export interface BusinessOutcomesSectionProps {
  onOpenContact: () => void;
}

export const BusinessOutcomesSection: React.FC<BusinessOutcomesSectionProps> = ({
  onOpenContact
}) => {
  return (
    <>
      {/* Section 2: Business Outcomes & Risk Reduction */}
      <section id="business-outcomes" aria-labelledby="outcomes-heading">
        <div className="section-header">
          <h2 id="outcomes-heading" className="section-title">
            Business Outcomes &amp; Risk Reduction
          </h2>
        </div>

        <div className="grid-3">
          <article className="surface-card">
            <div>
              <span className="badge badge-emerald" style={{ marginBottom: '12px' }}>
                FINANCIAL GOVERNANCE
              </span>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Prevent Unauthorized AI Spend
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                AI agents analyze and advise, but cannot release funds or orders without human
                sign-off.
              </p>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-emerald)' }}>
              Outcome: 100% human approval on high-value actions
            </div>
          </article>

          <article className="surface-card">
            <div>
              <span className="badge badge-blue" style={{ marginBottom: '12px' }}>
                DATA &amp; SECRET PROTECTION
              </span>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Eliminate Credential Leakage
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                Employee passwords &amp; API keys never reach AI models; sensitive data is masked in
                real time.
              </p>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-primary)' }}>
              Outcome: Zero raw secrets exposed to AI
            </div>
          </article>

          <article className="surface-card">
            <div>
              <span className="badge badge-amber" style={{ marginBottom: '12px' }}>
                COMPLIANCE &amp; AUDIT
              </span>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}
              >
                Audit-Ready Traceability
              </h3>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                Every user request, policy check, and human approval is linked in one
                tamper-evident trail.
              </p>
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#b45309' }}>
              Outcome: Ready for SOC2 &amp; ISO audits
            </div>
          </article>
        </div>
      </section>

      {/* Footer: Hiring & Business Partnership Callout */}
      <section className="cta-banner" aria-label="Leadership and Partnership">
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', marginBottom: '4px' }}>
            Looking for AI Security Architecture Leadership or Advisory Partnership?
          </h2>
          <p style={{ fontSize: '13px', color: '#94a3b8' }}>
            Available for Principal Security Architect roles, Zero Trust AI consulting, and
            enterprise PoC partnerships.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-emerald"
          onClick={onOpenContact}
          style={{ padding: '10px 20px', fontSize: '13.5px', flexShrink: 0 }}
        >
          Get in Touch / Connect
        </button>
      </section>
    </>
  );
};
