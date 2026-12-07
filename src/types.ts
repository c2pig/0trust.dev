export type AppRoute =
  | 'home'
  | 'labs'
  | 'design-system'
  | 'new-home'
  | 'new-lab-hub'
  | 'workforce-journey'
  | 'agentic-transaction'
  | 'data-byok'
  | 'resilience-tabletop'
  | 'secops-resilience'
  | 'devsecops-gatekeeper'
  | 'sase-tunnel'
  | 'secops-soar'
  | 'grc-compliance';

export interface ObservabilitySpan {
  id: string;
  traceparent: string;
  trace_id: string;
  span_id: string;
  parent_span_id: string;
  session_id: string;
  method: string;
  path: string;
  status: number;
  latency_ms: number;
  timestamp: string;
  otlp_export: 'configured' | 'in-lab-only';
  redacted_auth_header: string | null;
  redaction_applied: boolean;
  execution_origin: 'cloudflare-edge' | 'browser-webcrypto-fallback';
  response_summary: Record<string, unknown>;
}
