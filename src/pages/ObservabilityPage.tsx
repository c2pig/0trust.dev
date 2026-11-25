import React, { useState } from 'react';
import { Activity, ArrowLeft, ExternalLink, ShieldCheck, Layers, EyeOff, Radio } from 'lucide-react';

export interface ObservabilityPageProps {
  onBackHome: () => void;
}

const PUBLIC_DASHBOARD_URL = (
  (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
    ?.VITE_GRAFANA_PUBLIC_DASHBOARD_URL || ''
).trim();

const LAB_TELEMETRY_SERVICES = [
  { slug: 'workforce-journey', label: 'Lab 1 · Workforce Identity', service: 'zerotrust-lab-workforce-journey' },
  { slug: 'agentic-transaction', label: 'Lab 2 · Agentic ERP Overlay', service: 'zerotrust-lab-agentic-transaction' },
  { slug: 'secops-resilience', label: 'Lab 3 · AI Threat Defense', service: 'zerotrust-lab-secops-resilience' },
  { slug: 'devsecops-gatekeeper', label: 'Lab 4 · DevSecOps Gatekeeper', service: 'zerotrust-lab-devsecops-gatekeeper' },
  { slug: 'sase-tunnel', label: 'Lab 5 · SASE Browser Tunnel', service: 'zerotrust-lab-sase-tunnel' },
  { slug: 'secops-soar', label: 'Lab 6 · Automated SOAR', service: 'zerotrust-lab-secops-soar' },
  { slug: 'data-byok', label: 'Lab 7 · Data BYOK Shredding', service: 'zerotrust-lab-data-byok' },
  { slug: 'grc-compliance', label: 'Lab 8 · GRC & BNM RMiT', service: 'zerotrust-lab-grc-compliance' },
  { slug: 'resilience-tabletop', label: 'Lab 9 · Chaos Tabletop', service: 'zerotrust-lab-resilience-tabletop' }
];

export const ObservabilityPage: React.FC<ObservabilityPageProps> = ({ onBackHome }) => {
  const [iframeFailed, setIframeFailed] = useState(false);
  const hasConfiguredUrl = PUBLIC_DASHBOARD_URL.length > 0;

  return (
    <main
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '32px 24px 64px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}
    >
      {/* Header & Executive Summary */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '760px' }}>
          <button
            type="button"
            onClick={onBackHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'none',
              border: 'none',
              color: 'var(--accent-primary)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: 0,
              fontFamily: 'inherit',
              width: 'fit-content'
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to 0trust.dev Overview</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'var(--accent-emerald-dim)',
                color: 'var(--accent-emerald-ink)',
                border: '1px solid var(--accent-emerald-border)',
                borderRadius: '999px',
                padding: '3px 10px',
                fontSize: '11.5px',
                fontWeight: 700
              }}
            >
              <Radio size={12} />
              <span>LIVE OTLP/HTTP TELEMETRY · $0/MO MARGINAL COST</span>
            </span>
          </div>

          <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            Global Zero Trust Live Observability
          </h1>
          <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Real-time OpenTelemetry traces and redacted audit logs correlated across Cloudflare Edge (
            <code>0trust-dev-edge</code>, <code>0trust-lab-router</code>) and all 9 Cloud Run lab backends (
            <code>zerotrust-lab-*</code>) via W3C <code>traceparent</code> into Grafana Cloud (Tempo &amp; Loki).
          </p>
        </div>

        {hasConfiguredUrl && (
          <a
            href={PUBLIC_DASHBOARD_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              padding: '9px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <span>Open in Grafana</span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>

      {/* Live Grafana Public Dashboard Embed or $0 Guided Sandbox Fallback */}
      <section
        aria-label="Grafana Cloud Public Dashboard"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-md)',
          overflow: 'hidden'
        }}
      >
        {hasConfiguredUrl && !iframeFailed ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 18px',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                fontSize: '12px',
                color: 'var(--text-secondary)'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                <Activity size={14} color="#059669" />
                <span>Grafana Cloud Read-Only Public Dashboard</span>
              </span>
              <a
                href={PUBLIC_DASHBOARD_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontWeight: 600, fontSize: '12px' }}
              >
                Open in Grafana ↗
              </a>
            </div>
            <iframe
              title="0trust.dev Zero Trust Live Observability (Grafana Cloud)"
              src={PUBLIC_DASHBOARD_URL}
              onError={() => setIframeFailed(true)}
              style={{
                width: '100%',
                height: '760px',
                border: 'none',
                display: 'block',
                backgroundColor: '#ffffff'
              }}
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </div>
        ) : (
          <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--accent-amber-dim)',
                border: '1px solid var(--accent-amber-border)',
                color: 'var(--accent-amber-ink)'
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 600 }}>
                {iframeFailed
                  ? 'Grafana Public Dashboard iframe embedding was blocked by browser policy. Use "Open in Grafana ↗" above or inspect the $0 Guided Sandbox summary below.'
                  : '$0 Guided Sandbox Mode: VITE_GRAFANA_PUBLIC_DASHBOARD_URL is not configured in this environment. Showing the 4 live telemetry panels and 9-lab service contract.'}
              </div>
            </div>

            {/* 4-Panel Guided Sandbox Preview */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px'
              }}
            >
              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-canvas)'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  PANEL 1 · ENFORCEMENT RATIO
                </div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  Allow vs. Deny (2xx vs 401/403)
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Tracks <code>http.status_code</code> across edge and Cloud Run gates, proving unauthenticated or policy-violating calls fail closed with <code>401/403</code>.
                </p>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-canvas)'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  PANEL 2 · 2-HOP LATENCY BUDGET
                </div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  Edge → Cloud Run P50 / P95
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Measures <code>0trust.latency_ms</code> per <code>service.name</code> across Cloudflare Workers/Pages and Cloud Run origins.
                </p>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-canvas)'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  PANEL 3 · 9-LAB COVERAGE
                </div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  Request Volume by Lab Service
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Aggregates traffic across <code>0trust-dev-edge</code>, <code>0trust-lab-router</code>, and all 9 <code>zerotrust-lab-*</code> backends.
                </p>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-canvas)'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  PANEL 4 · TEMPO CORRELATION
                </div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  Redacted Loki Log Stream
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Streams sanitized JSON logs with clickable <code>trace_id</code> links into Grafana Cloud Tempo.
                </p>
              </div>
            </div>

            {/* 9-Lab Service Directory */}
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px' }}>
                INSTRUMENTED SERVICES (CLOUDFLARE EDGE + 9 CLOUD RUN LABS)
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '8px'
                }}
              >
                {LAB_TELEMETRY_SERVICES.map((item) => (
                  <div
                    key={item.slug}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)'
                    }}
                  >
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.label}
                    </span>
                    <code style={{ fontSize: '11px', color: 'var(--accent-primary)' }}>{item.service}</code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Architecture & Zero-PII Redaction Cards */}
      <section
        aria-label="Telemetry Architecture and Zero-PII Guarantees"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '16px'
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Layers size={18} color="#2563eb" />
            <h2 style={{ fontSize: '15px', fontWeight: 700 }}>2-Hop W3C traceparent Correlation</h2>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            <code>0trust-lab-router</code> parses or mints a 16-byte <code>traceId</code> and fresh 8-byte{' '}
            <code>edgeSpanId</code>, forwarding <code>traceparent: 00-&lt;traceId&gt;-&lt;edgeSpanId&gt;-01</code>{' '}
            upstream to Cloud Run. Each lab backend emits a child span sharing the exact <code>traceId</code>.
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <EyeOff size={18} color="#d97706" />
            <h2 style={{ fontSize: '15px', fontWeight: 700 }}>Strict Zero-PII &amp; JWT Redaction</h2>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            <code>redactJwtSignatures()</code> strips every JWT signature before OTLP export. Query strings are stripped
            from <code>http.target</code>, and raw <code>Authorization</code>, <code>Cookie</code>,{' '}
            <code>X-Lab-Router-Secret</code>, and client IPs are never exported.
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <ShieldCheck size={18} color="#059669" />
            <h2 style={{ fontSize: '15px', fontWeight: 700 }}>Non-Blocking $0/mo OTLP Export</h2>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            All OTLP <code>/v1/traces</code> and <code>/v1/logs</code> calls execute asynchronously inside{' '}
            <code>waitUntil()</code> with fail-safe error swallowing—ensuring 0ms user latency impact and full
            resilience even if telemetry ingestion is offline.
          </p>
        </div>
      </section>
    </main>
  );
};
