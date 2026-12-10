/**
 * Edge security signals (J09 phase 1b): the Turnstile lease outcome and use of the E2E service-token bypass, sent to Grafana as
 * OTLP log records. Operational telemetry only (best effort, never blocks or changes a routing decision). Never logs the Turnstile
 * token, the Access JWT, a service-token secret, cookies or the client IP. The token id is the Access client id (not a secret).
 */
import { buildOtlpHeaders, buildResourceAttributes, redactSensitiveStrings, type OtlpAttribute } from '../../../functions/api/_telemetry.ts';

export const CI_RUN_ID_HEADER = 'x-ci-run-id';
/** GitHub Actions run ids are numeric. The header is a tripwire next to the Access service token, not authentication. */
const CI_RUN_ID_PATTERN = /^[0-9]{5,20}$/;
/** GitHub-hosted runners egress from Azure. Override with E2E_EXPECTED_ASNS (comma separated). */
const DEFAULT_EXPECTED_ASNS = '8075';

export type SecuritySeverity = 'info' | 'warn' | 'critical';
export interface SecurityEvent {
  name: 'turnstile.lease' | 'lease.denied' | 'lease.started' | 'lease.ended' | 'e2e.bypass';
  outcome: string;
  reason?: string;
  severity: SecuritySeverity;
  lab?: string;
  path?: string;
  attrs?: Record<string, string | number | boolean | undefined>;
}

export interface SecurityEnv {
  OTLP_ENDPOINT?: string;
  OTLP_AUTH_HEADER?: string;
  ENVIRONMENT?: string;
  E2E_EXPECTED_ASNS?: string;
}

/** Map a Turnstile verification result to an outcome (pass, fail, error) and a short reason. Never includes the token. */
export function turnstileOutcome(r: { ok: boolean; errorCode?: string; errorCodes?: string[] }): { outcome: 'pass' | 'fail' | 'error'; reason: string } {
  if (r.ok) return { outcome: 'pass', reason: 'verified' };
  switch (r.errorCode) {
    case 'TURNSTILE_TOKEN_MISSING': return { outcome: 'fail', reason: 'missing' };
    case 'TURNSTILE_VERIFICATION_FAILED': return { outcome: 'fail', reason: r.errorCodes?.includes('timeout-or-duplicate') ? 'expired' : 'invalid' };
    case 'TURNSTILE_HOSTNAME_MISMATCH': return { outcome: 'fail', reason: 'hostname_mismatch' };
    case 'TURNSTILE_ACTION_MISMATCH': return { outcome: 'fail', reason: 'action_mismatch' };
    default: return { outcome: 'error', reason: (r.errorCode ?? 'unknown').replace(/^TURNSTILE_/, '').toLowerCase() };
  }
}

/** What the E2E bypass looked like: did the call carry a CI run id, and did it come from an expected network. */
export function assessE2eBypass(request: Request, env: SecurityEnv): { severity: SecuritySeverity; attrs: Record<string, string | number | boolean | undefined> } {
  const raw = request.headers.get(CI_RUN_ID_HEADER)?.trim() ?? '';
  const runIdValid = CI_RUN_ID_PATTERN.test(raw);
  const cf = (request as { cf?: { asn?: number; country?: string } }).cf;
  const expected = (env.E2E_EXPECTED_ASNS ?? DEFAULT_EXPECTED_ASNS).split(',').map((x) => x.trim()).filter(Boolean);
  const networkKnown = typeof cf?.asn === 'number';
  const networkExpected = networkKnown ? expected.includes(String(cf!.asn)) : undefined;
  // Without a CI run id the token was used outside the workflow: page security. An unexpected network with a run id is a warning.
  const severity: SecuritySeverity = !runIdValid ? 'critical' : networkExpected === false ? 'warn' : 'info';
  return {
    severity,
    attrs: {
      'e2e.ci_run_id_present': runIdValid,
      'e2e.ci_run_id': runIdValid ? raw : undefined,
      'e2e.network_expected': networkExpected,
      'net.asn': cf?.asn,
      'geo.country': cf?.country,
      'e2e.outside_ci': !runIdValid
    }
  };
}

const sev = { info: [9, 'INFO'], warn: [13, 'WARN'], critical: [21, 'FATAL'] } as const;
const safe = (v: string) => redactSensitiveStrings(v).redacted;

export function buildSecurityLogPayload(env: SecurityEnv, ev: SecurityEvent, nowMs = Date.now()) {
  const [severityNumber, severityText] = sev[ev.severity];
  const attrs: Record<string, string | number | boolean | undefined> = {
    'event.name': `edge.${ev.name}`, '0trust.layer': 'edge', '0trust.outcome': ev.outcome, '0trust.reason': ev.reason, '0trust.severity': ev.severity,
    '0trust.lab_slug': ev.lab, 'http.target': ev.path ? safe(ev.path) : undefined, ...ev.attrs
  };
  const attributes: OtlpAttribute[] = [];
  for (const [key, v] of Object.entries(attrs)) {
    if (v === undefined) continue;
    attributes.push({ key, value: typeof v === 'string' ? { stringValue: safe(v) } : typeof v === 'boolean' ? { boolValue: v } : Number.isInteger(v) ? { intValue: v } : { stringValue: String(v) } });
  }
  const t = `${nowMs}000000`;
  return {
    resourceLogs: [{
      resource: { attributes: buildResourceAttributes('0trust-lab-router', env.ENVIRONMENT) },
      scopeLogs: [{
        scope: { name: '0trust.edge.security', version: '1.0.0' },
        logRecords: [{
          timeUnixNano: t, observedTimeUnixNano: t, severityNumber, severityText,
          body: { stringValue: JSON.stringify({ event: ev.name, outcome: ev.outcome, reason: ev.reason, lab: ev.lab, severity: ev.severity, lease_id: ev.attrs?.['lease.id'], duration_s: ev.attrs?.['lease.duration_s'] }) },
          attributes
        }]
      }]
    }]
  };
}

/** Send one event and resolve when done. Never rejects. For code with no request context (a Durable Object alarm) that can await it. */
export async function sendSecurityEvent(env: SecurityEnv, ev: SecurityEvent): Promise<void> {
  const base = env.OTLP_ENDPOINT?.trim();
  if (!base) return;
  try {
    const url = `${base.replace(/\/$/, '')}/v1/logs`;
    await fetch(url, { method: 'POST', headers: buildOtlpHeaders(env), body: JSON.stringify(buildSecurityLogPayload(env, ev)) });
  } catch {
    // A telemetry failure must never change a routing or lease decision.
  }
}

/** Fire and forget. Errors are swallowed on purpose: a telemetry failure must never change a routing or lease decision. */
export function exportSecurityEvent(env: SecurityEnv, ctx: { waitUntil?: (p: Promise<unknown>) => void } | undefined, ev: SecurityEvent): void {
  if (!env.OTLP_ENDPOINT?.trim() || typeof ctx?.waitUntil !== 'function') return;
  try {
    ctx.waitUntil(sendSecurityEvent(env, ev));
  } catch {
    // A synchronous failure must not reach the request path either.
  }
}
