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
      backgroundColor: '#ecfdf5',
      color: '#065f46',
      border: '1px solid #a7f3d0'
    };
  }
  if (status === 401 || status === 403) {
    return {
      backgroundColor: '#fef2f2',
      color: '#991b1b',
      border: '1px solid #fecaca'
    };
  }
  return {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    border: '1px solid #fde68a'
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
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 60,
        backgroundColor: '#0f172a',
        color: '#e2e8f0',
        borderTop: '2px solid #f59e0b',
        boxShadow: '0 -8px 30px rgba(15, 23, 42, 0.25)'
      }}
    >
      {/* Collapsed / Header Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 24px',
          gap: '12px',
          flexWrap: 'wrap',
          cursor: 'pointer'
        }}
        onClick={() => setIsExpanded((prev) => !prev)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#78350f',
              color: '#fef3c7',
              padding: '3px 9px',
              borderRadius: '5px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.04em'
            }}
          >
            <Activity size={13} />
            <span>SHARED OBSERVABILITY</span>
          </span>

          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
            <code style={{ color: '#fcd34d' }}>functions/api/_middleware.ts</code>
          </span>

          <span
            style={{
              fontSize: '11.5px',
              backgroundColor: '#1e293b',
              padding: '2px 8px',
              borderRadius: '4px',
              color: '#cbd5e1',
              fontFamily: 'var(--font-mono)'
            }}
          >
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
              <code style={{ color: '#38bdf8', fontSize: '11.5px' }}>
                {latestSpan.method} {latestSpan.path}
              </code>
              <span style={{ color: '#a7f3d0', fontSize: '11.5px', fontFamily: 'var(--font-mono)' }}>
                {latestSpan.latency_ms}ms
              </span>
              {latestSpan.redaction_applied && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: '#fcd34d',
                    fontSize: '11px'
                  }}
                >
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
            padding: '14px 24px 18px',
            maxHeight: '300px',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'minmax(320px, 1.15fr) minmax(320px, 1fr)',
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
