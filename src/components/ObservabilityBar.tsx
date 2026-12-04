import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Radio,
  Trash2
} from 'lucide-react';
import { ObservabilitySpan } from '../types';

export interface ObservabilityBarProps {
  spans: ObservabilitySpan[];
  onClear?: () => void;
}

function getStatusPillStyle(status: number): React.CSSProperties {
  if (status >= 200 && status < 300) {
    return {
      backgroundColor: 'var(--accent-emerald-dim)',
      color: 'var(--accent-emerald-ink)',
      border: '1px solid var(--accent-emerald-border)'
    };
  }
  if (status === 401 || status === 403) {
    return {
      backgroundColor: 'var(--accent-crimson-dim)',
      color: 'var(--accent-crimson-ink)',
      border: '1px solid var(--accent-crimson-border)'
    };
  }
  return {
    backgroundColor: 'var(--accent-amber-dim)',
    color: 'var(--accent-amber-ink)',
    border: '1px solid var(--accent-amber-border)'
  };
}

export const ObservabilityBar: React.FC<ObservabilityBarProps> = ({ spans, onClear }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);

  const latestSpan = spans[0] || null;
  const activeSpan =
    spans.find((s) => s.id === selectedSpanId) || latestSpan;

  return (
    <section
      aria-label="Shared Observability & Trace Bar"
      className="obs-bar"
    >
      {/* Collapsed / Header Strip */}
      <div
        className="obs-bar-strip"
        onClick={() => setIsExpanded((prev) => !prev)}
      >
        <div className="obs-bar-left">
          <span className="obs-bar-tag">
            <Activity size={13} />
            <span>SHARED OBSERVABILITY</span>
          </span>

          <span className="obs-bar-source">
            <code>functions/api/_middleware.ts</code>
          </span>

          <span className="obs-bar-count">
            {spans.length} {spans.length === 1 ? 'span' : 'spans'}
          </span>

          {latestSpan && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
              <span
                style={{
                  ...getStatusPillStyle(latestSpan.status),
                  padding: '1px 7px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)'
                }}
              >
                HTTP {latestSpan.status}
              </span>
              <code className="obs-bar-endpoint">
                {latestSpan.method} {latestSpan.path}
              </code>
              <span className="obs-bar-latency">
                {latestSpan.latency_ms}ms
              </span>
              {latestSpan.redaction_applied && (
                <span className="obs-bar-redacted">
                  <EyeOff size={12} />
                  <span>JWT Sig Redacted</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
          onClick={(e) => e.stopPropagation()}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11px',
              color: '#94a3b8'
            }}
            title="Async OTLP/HTTP export via Cloudflare waitUntil() (0ms user delay)"
          >
            <Radio size={12} color="#10b981" />
            <span>
              OTLP waitUntil:{' '}
              <strong style={{ color: '#e2e8f0' }}>
                {latestSpan?.otlp_export === 'configured' ? 'Grafana / New Relic' : 'In-Lab Sync'}
              </strong>
            </span>
          </span>

          {onClear && spans.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#1e293b',
                color: '#cbd5e1',
                border: '1px solid #334155',
                borderRadius: '5px',
                padding: '4px 8px',
                fontSize: '11px',
                cursor: 'pointer'
              }}
            >
              <Trash2 size={12} />
              <span>Clear</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              backgroundColor: '#f59e0b',
              color: '#0f172a',
              border: 'none',
              borderRadius: '5px',
              padding: '4px 10px',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <span>{isExpanded ? 'Hide Trace Drawer' : 'Open Live Trace Drawer'}</span>
            {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded Drawer */}
      {isExpanded && (
        <div
          style={{
            borderTop: '1px solid #1e293b',
            padding: '14px 20px 18px',
            maxHeight: '300px',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px'
          }}
        >
          {/* Left: W3C Trace Waterfall */}
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '8px'
              }}
            >
              W3C Trace Waterfall (Intercepted /api/* Calls)
            </div>

            {spans.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#1e293b',
                  border: '1px dashed #334155',
                  borderRadius: '8px',
                  padding: '18px',
                  fontSize: '12.5px',
                  color: '#94a3b8'
                }}
              >
                No API spans captured yet. Trigger Step 1, Step 2, or Step 3 to observe live W3C{' '}
                <code>traceparent</code> propagation, edge latency, and automatic JWT redaction.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {spans.map((span) => {
                  const isSelected = activeSpan?.id === span.id;
                  const barWidthPct = Math.min(100, Math.max(8, span.latency_ms * 2));
                  return (
                    <button
                      key={span.id}
                      type="button"
                      onClick={() => setSelectedSpanId(span.id)}
                      style={{
                        textAlign: 'left',
                        backgroundColor: isSelected ? '#1e293b' : '#0b1220',
                        border: isSelected ? '1px solid #f59e0b' : '1px solid #1e293b',
                        borderRadius: '6px',
                        padding: '8px 10px',
                        cursor: 'pointer',
                        color: '#e2e8f0',
                        fontFamily: 'inherit'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginBottom: '4px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              ...getStatusPillStyle(span.status),
                              padding: '1px 6px',
                              borderRadius: '4px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              fontFamily: 'var(--font-mono)'
                            }}
                          >
                            {span.status}
                          </span>
                          <code style={{ fontSize: '12px', color: '#38bdf8' }}>
                            {span.method} {span.path}
                          </code>
                        </div>
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#a7f3d0',
                            fontFamily: 'var(--font-mono)'
                          }}
                        >
                          {span.latency_ms}ms
                        </span>
                      </div>

                      <div
                        style={{
                          height: '4px',
                          backgroundColor: '#1e293b',
                          borderRadius: '999px',
                          overflow: 'hidden',
                          marginBottom: '4px'
                        }}
                      >
                        <div
                          style={{
                            width: `${barWidthPct}%`,
                            height: '100%',
                            backgroundColor: span.status >= 400 ? '#f87171' : '#10b981'
                          }}
                        />
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '10.5px',
                          color: '#94a3b8',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        <span>trace: {span.trace_id.slice(0, 16)}…</span>
                        <span>{span.execution_origin === 'cloudflare-edge' ? 'Edge Worker' : 'Browser WebCrypto'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Redacted JSON Log & Header Inspector */}
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '8px'
              }}
            >
              Redacted Log &amp; Span Inspector
            </div>
            {activeSpan ? (
              <pre
                style={{
                  backgroundColor: '#020617',
                  border: '1px solid #1e293b',
                  borderRadius: '8px',
                  padding: '12px',
                  fontSize: '11.5px',
                  lineHeight: 1.5,
                  color: '#e2e8f0',
                  overflowX: 'auto',
                  maxHeight: '220px',
                  margin: 0
                }}
              >
                {JSON.stringify(
                  {
                    traceparent: activeSpan.traceparent,
                    session_id: activeSpan.session_id,
                    http: `${activeSpan.method} ${activeSpan.path} -> ${activeSpan.status}`,
                    latency_ms: activeSpan.latency_ms,
                    authorization_header: activeSpan.redacted_auth_header || '(none)',
                    redaction_applied: activeSpan.redaction_applied,
                    otlp_export: activeSpan.otlp_export,
                    response_summary: activeSpan.response_summary
                  },
                  null,
                  2
                )}
              </pre>
            ) : (
              <div
                style={{
                  backgroundColor: '#1e293b',
                  borderRadius: '8px',
                  padding: '18px',
                  fontSize: '12px',
                  color: '#94a3b8'
                }}
              >
                Select a span to inspect its redacted telemetry payload.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
