import {
  WorkforceJourneyDecodedJwt,
  WorkforceJourneyPersonaId,
  WorkforceJourneyRole,
  WorkforceJourneyScimRecord,
  ObservabilitySpan
} from '../types';

export interface WorkforceJourneyApiCallResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T;
  span: ObservabilitySpan;
}

export interface WorkforceJourneyConfig {
  sandbox_available: boolean;
  entra_external_id_configured: boolean;
  pam_api_configured: boolean;
  privileged_group_configured: boolean;
}

export interface WorkforceJourneyProvisionData {
  status?: string;
  error?: string;
  rule_id?: string;
  message?: string;
  conflicting_roles?: string[];
  persona?: { id: string; name: string; email: string; department: string };
  roles?: string[];
  session_jwt?: string;
  decoded_claims?: WorkforceJourneyDecodedJwt;
  scim_record?: WorkforceJourneyScimRecord;
  idp_mode?: string;
  storage?: string;
  external_sync?: string;
  graph_request_id?: string;
}

export interface WorkforceJourneyJitData {
  status?: string;
  error?: string;
  code?: string;
  message?: string;
  policy?: string;
  justification?: string;
  expires_in?: number;
  jit_jwt?: string;
  decoded_claims?: WorkforceJourneyDecodedJwt;
  scim_record?: WorkforceJourneyScimRecord;
  idp_mode?: string;
  external_sync?: string;
  graph_request_id?: string;
  pam_api_status?: string;
}

export type WorkforceJourneyTargetEndpoint = 'ledger_read' | 'payment_create' | 'payment_approve';

export interface WorkforceJourneyProtectedData {
  status?: string;
  error?: string;
  code?: string;
  message?: string;
  http_status?: number;
  resource?: string;
  required_role?: string;
  action?: string;
  actor?: string;
  roles?: string[];
  scope?: string;
  jti?: string;
  remaining_seconds?: number;
  verified_checks?: string[];
}

export interface WorkforceJourneyLogoutData {
  status?: string;
  error?: string;
  session_id?: string;
  revoked_jtis?: string[];
  caep_event?: Record<string, unknown>;
  scim_record?: WorkforceJourneyScimRecord;
  idp_mode?: string;
  storage?: string;
  external_sync?: string;
  graph_request_id?: string;
}

export async function fetchWorkforceJourneyConfig(): Promise<WorkforceJourneyConfig> {
  try {
    const res = await fetch('/api/workforce-journey/config', { cache: 'no-store' });
    const ct = res.headers.get('Content-Type') || '';
    if (res.ok && ct.includes('application/json')) {
      return (await res.json()) as WorkforceJourneyConfig;
    }
  } catch {
    // Fallback when running static Vite dev
  }
  return {
    sandbox_available: true,
    entra_external_id_configured: false,
    pam_api_configured: false,
    privileged_group_configured: false
  };
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createVisitorSessionId(): string {
  return `vis_${randomHex(6)}`;
}

function generateClientTraceparent(): string {
  return `00-${randomHex(16)}-${randomHex(8)}-01`;
}

function redactJwtInAuth(authHeader: string | null): { redacted: string | null; changed: boolean } {
  if (!authHeader) return { redacted: null, changed: false };
  let changed = false;
  const redacted = authHeader.replace(
    /\b(eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.)([A-Za-z0-9_-]+)\b/g,
    (_m, prefix) => {
      changed = true;
      return `${prefix}***REDACTED***`;
    }
  );
  return { redacted, changed };
}

function redactSummary(data: Record<string, unknown>): Record<string, unknown> {
  const clone: Record<string, unknown> = { ...data };
  delete clone._telemetry;
  for (const key of ['session_jwt', 'jit_jwt']) {
    if (typeof clone[key] === 'string') {
      clone[key] = redactJwtInAuth(clone[key] as string).redacted;
    }
  }
  return clone;
}

// ============================================================================
// Browser WebCrypto Fallback (only used if Cloudflare Functions are not mounted,
// e.g. plain `vite dev` without `wrangler pages dev`)
// ============================================================================
const FALLBACK_KEY = '0trust-dev-lab1-ephemeral-hmac-key-v1';
const fallbackDirStore = new Map<string, WorkforceJourneyScimRecord>();
const fallbackRevokedSet = new Set<string>();

function toB64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromB64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const buf = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function fallbackSignJwt(payload: Record<string, unknown>): Promise<{
  token: string;
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
}> {
  const header = { alg: 'HS256', typ: 'JWT', kid: '0trust-browser-hs256-fallback' };
  const h = toB64Url(new TextEncoder().encode(JSON.stringify(header)));
  const p = toB64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(FALLBACK_KEY),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`));
  return { token: `${h}.${p}.${toB64Url(new Uint8Array(sig))}`, header, payload };
}

async function fallbackVerifyJwt(token: string): Promise<{
  valid: boolean;
  error?: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
}> {
  const parts = token.trim().split('.');
  if (parts.length !== 3) return { valid: false, error: 'Malformed JWT.' };
  try {
    const header = JSON.parse(new TextDecoder().decode(fromB64Url(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(fromB64Url(parts[1])));
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(FALLBACK_KEY),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      fromB64Url(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    if (!ok) return { valid: false, error: 'Invalid JWT signature (WebCrypto HMAC-SHA256 mismatch).' };
    return { valid: true, header, payload };
  } catch {
    return { valid: false, error: 'Failed to decode JWT.' };
  }
}

const PERSONAS: Record<WorkforceJourneyPersonaId, { id: string; name: string; email: string; department: string }> = {
  'alex-chen': { id: 'alex-chen', name: 'Alex Chen', email: 'alex.chen@acme-corp.io', department: 'Finance Operations' },
  'sarah-lin': { id: 'sarah-lin', name: 'Sarah Lin', email: 'sarah.lin@acme-corp.io', department: 'Payments Engineering' },
  'jordan-patel': { id: 'jordan-patel', name: 'Jordan Patel', email: 'jordan.patel@acme-corp.io', department: 'Security Audit' }
};

async function runBrowserFallback(
  path: string,
  body: Record<string, unknown>,
  authHeader: string | null,
  sessionId: string
): Promise<{ status: number; data: Record<string, unknown> }> {
  const nowSec = Math.floor(Date.now() / 1000);

  if (path === '/api/workforce-journey/login-provision') {
    const persona = PERSONAS[(body.personaId as WorkforceJourneyPersonaId) || 'alex-chen'] || PERSONAS['alex-chen'];
    const roles = (body.roles as string[]) || [];
    if (roles.length === 0) {
      return { status: 400, data: { error: 'ROLES_REQUIRED', message: 'Select at least one role.' } };
    }
    if (roles.includes('Payment Creator') && roles.includes('Audit Approver')) {
      return {
        status: 403,
        data: {
          error: 'SOD_CONFLICT',
          rule_id: 'SOD-FIN-001',
          message: 'Separation of Duties Violation: "Payment Creator" cannot simultaneously hold "Audit Approver".',
          conflicting_roles: ['Payment Creator', 'Audit Approver']
        }
      };
    }
    const jti = `sess_${randomHex(6)}`;
    const scim: WorkforceJourneyScimRecord = {
      schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
      id: `scim_${persona.id}`,
      userName: persona.email,
      displayName: persona.name,
      department: persona.department,
      active: true,
      status: 'ACTIVE',
      roles,
      active_jtis: [jti],
      provisioned_at: new Date().toISOString(),
      idp_adapter: 'edge-webcrypto'
    };
    fallbackDirStore.set(sessionId, scim);
    const signed = await fallbackSignJwt({
      iss: 'https://iam.0trust.dev',
      sub: persona.id,
      email: persona.email,
      name: persona.name,
      department: persona.department,
      roles,
      scope: 'session:base',
      token_type: 'session',
      jti,
      sid: sessionId,
      iat: nowSec,
      exp: nowSec + 3600
    });
    return {
      status: 200,
      data: {
        status: 'PROVISIONED',
        persona,
        roles,
        session_jwt: signed.token,
        decoded_claims: { header: signed.header, payload: signed.payload },
        scim_record: scim,
        idp_mode: 'edge-webcrypto',
        storage: 'browser-fallback',
        external_sync: 'Browser WebCrypto Fallback (Edge Functions active on 0trust.dev)'
      }
    };
  }

  if (path === '/api/workforce-journey/request-jit') {
    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!token) return { status: 401, data: { error: 'MISSING_SESSION_TOKEN', message: 'Authorization Bearer token required.' } };
    const v = await fallbackVerifyJwt(token);
    if (!v.valid || !v.payload) return { status: 401, data: { error: 'INVALID_SESSION_TOKEN', message: v.error } };
    const p = v.payload;
    if (p.token_type !== 'session') return { status: 403, data: { error: 'INVALID_TOKEN_TYPE', message: 'Expected Step 1 Session Token.' } };
    if (fallbackRevokedSet.has(`${sessionId}:${p.jti}`)) {
      return { status: 401, data: { error: 'TOKEN_REVOKED', code: 'CAEP_SESSION_REVOKED', message: 'Session token revoked.' } };
    }
    const jitJti = `jit_${randomHex(6)}`;
    const signed = await fallbackSignJwt({
      ...p,
      iss: 'https://pam.0trust.dev',
      scope: 'admin:temp',
      token_type: 'jit_elevated',
      jti: jitJti,
      elevated_from_jti: p.jti,
      iat: nowSec,
      exp: nowSec + 900
    });
    const dir = fallbackDirStore.get(sessionId);
    if (dir && !dir.active_jtis.includes(jitJti)) dir.active_jtis.push(jitJti);
    return {
      status: 200,
      data: {
        status: 'JIT_GRANTED',
        policy: 'IAM-JIT-15M',
        justification: body.justification || 'Emergency production payment audit',
        expires_in: 900,
        jit_jwt: signed.token,
        decoded_claims: { header: signed.header, payload: signed.payload },
        scim_record: dir
      }
    };
  }

  if (path === '/api/workforce-journey/protected-call') {
    const endpointRules: Record<WorkforceJourneyTargetEndpoint, { resource: string; requiredRoles: string[]; requiredLabel: string }> = {
      ledger_read: { resource: 'GET /api/v1/ledger/read', requiredRoles: ['Viewer', 'Payment Creator', 'Audit Approver'], requiredLabel: 'Viewer' },
      payment_create: { resource: 'POST /api/v1/payments/create', requiredRoles: ['Payment Creator'], requiredLabel: 'Payment Creator' },
      payment_approve: { resource: 'POST /api/v1/payments/approve', requiredRoles: ['Audit Approver'], requiredLabel: 'Audit Approver' }
    };
    const ep = (body.target_endpoint as WorkforceJourneyTargetEndpoint) in endpointRules
      ? (body.target_endpoint as WorkforceJourneyTargetEndpoint)
      : 'ledger_read';
    const rule = endpointRules[ep];

    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!token) return { status: 401, data: { error: 'MISSING_BEARER_TOKEN', resource: rule.resource, message: 'Authorization Bearer token required.' } };
    const v = await fallbackVerifyJwt(token);
    if (!v.valid || !v.payload) return { status: 401, data: { error: 'INVALID_TOKEN', resource: rule.resource, message: v.error } };
    const p = v.payload;
    if (
      fallbackRevokedSet.has(`${sessionId}:${p.jti}`) ||
      (typeof p.elevated_from_jti === 'string' && fallbackRevokedSet.has(`${sessionId}:${p.elevated_from_jti}`))
    ) {
      return {
        status: 401,
        data: {
          error: 'TOKEN_REVOKED',
          code: 'CAEP_SESSION_REVOKED',
          resource: rule.resource,
          jti: p.jti,
          message: 'HTTP 401 Revoked: Session was terminated by Universal Logout (OpenID CAEP).'
        }
      };
    }
    if (body.simulate_expired || Number(p.exp) <= nowSec) {
      return {
        status: 401,
        data: {
          error: 'TOKEN_EXPIRED',
          resource: rule.resource,
          jti: p.jti,
          message: 'HTTP 401 Expired: 15-minute JIT elevation window has elapsed.'
        }
      };
    }
    if (p.scope !== 'admin:temp' || p.token_type !== 'jit_elevated') {
      return { status: 403, data: { error: 'INSUFFICIENT_SCOPE', resource: rule.resource, message: 'Standing privilege denied. Present 15m JIT token.' } };
    }
    const rolesArr = Array.isArray(p.roles) ? (p.roles as string[]) : [];
    if (!rolesArr.some((r) => rule.requiredRoles.includes(r))) {
      return {
        status: 403,
        data: {
          error: 'ROLE_DENIED',
          resource: rule.resource,
          required_role: rule.requiredLabel,
          token_roles: rolesArr,
          message: `HTTP 403 Forbidden: Token lacks required role "${rule.requiredLabel}".`
        }
      };
    }
    return {
      status: 200,
      data: {
        status: 'AUTHORIZED',
        http_status: 200,
        resource: rule.resource,
        required_role: rule.requiredLabel,
        action: body.action || ep.toUpperCase(),
        actor: p.email,
        roles: rolesArr,
        scope: p.scope,
        jti: p.jti,
        remaining_seconds: Math.max(0, Number(p.exp) - nowSec),
        verified_checks: [
          'WebCrypto HMAC-SHA256 signature valid',
          'Revocation check: NOT REVOKED',
          'Token exp > now (within 15m JIT window)',
          'Scope == admin:temp (JIT elevated)',
          `RBAC role check: "${rule.requiredLabel}" present`
        ]
      }
    };
  }

  if (path === '/api/workforce-journey/logout') {
    const dir = fallbackDirStore.get(sessionId);
    const revoked: string[] = [];
    if (dir) {
      dir.active = false;
      dir.status = 'REVOKED';
      dir.revoked_at = new Date().toISOString();
      for (const j of dir.active_jtis) {
        fallbackRevokedSet.add(`${sessionId}:${j}`);
        revoked.push(j);
      }
    }
    for (const tok of [authHeader?.replace(/^Bearer\s+/i, '').trim(), body.session_jwt as string, body.jit_jwt as string]) {
      if (tok) {
        const v = await fallbackVerifyJwt(tok);
        if (v.valid && v.payload?.jti) {
          const j = String(v.payload.jti);
          fallbackRevokedSet.add(`${sessionId}:${j}`);
          if (!revoked.includes(j)) revoked.push(j);
          if (typeof v.payload.elevated_from_jti === 'string') {
            fallbackRevokedSet.add(`${sessionId}:${v.payload.elevated_from_jti}`);
            if (!revoked.includes(v.payload.elevated_from_jti)) revoked.push(v.payload.elevated_from_jti);
          }
        }
      }
    }
    return {
      status: 200,
      data: {
        status: 'UNIVERSAL_LOGOUT_COMPLETE',
        session_id: sessionId,
        revoked_jtis: revoked,
        scim_record: dir || null,
        caep_event: {
          iss: 'https://iam.0trust.dev',
          jti: `caep_${randomHex(6)}`,
          iat: nowSec,
          events: {
            'https://schemas.openid.net/secevent/caep/event-type/session-revoked': {
              subject: { format: 'email', email: dir?.userName || 'alex.chen@acme-corp.io' },
              event_timestamp: nowSec,
              initiating_entity: 'user'
            }
          }
        }
      }
    };
  }

  return { status: 404, data: { error: 'NOT_FOUND' } };
}

export async function callWorkforceJourneyApi<T = Record<string, unknown>>(
  path: string,
  options: {
    sessionId: string;
    body?: Record<string, unknown>;
    bearerToken?: string;
  }
): Promise<WorkforceJourneyApiCallResult<T>> {
  const traceparent = generateClientTraceparent();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Session-Id': options.sessionId,
    traceparent
  };
  if (options.bearerToken) {
    headers['Authorization'] = `Bearer ${options.bearerToken.trim()}`;
  }

  const start = performance.now();

  try {
    const res = await fetch(path, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...(options.body || {}), sessionId: options.sessionId })
    });

    const contentType = res.headers.get('Content-Type') || '';
    if (contentType.includes('application/json')) {
      const json = (await res.json()) as Record<string, unknown>;
      const t = json._telemetry as Record<string, unknown> | undefined;
      const traceParts = traceparent.split('-');
      const span: ObservabilitySpan = {
        id: `span_${randomHex(5)}`,
        traceparent: String(t?.traceparent || traceparent),
        trace_id: String(t?.trace_id || traceParts[1]),
        span_id: String(t?.span_id || traceParts[2]),
        parent_span_id: String(t?.parent_span_id || '0000000000000000'),
        session_id: String(t?.session_id || options.sessionId),
        method: 'POST',
        path,
        status: res.status,
        latency_ms: Number(t?.latency_ms || Math.max(1, Math.round(performance.now() - start))),
        timestamp: String(t?.timestamp || new Date().toISOString()),
        otlp_export: t?.otlp_export === 'configured' ? 'configured' : 'in-lab-only',
        redacted_auth_header:
          typeof t?.redacted_auth_header === 'string'
            ? t.redacted_auth_header
            : redactJwtInAuth(headers['Authorization'] || null).redacted,
        redaction_applied: Boolean(
          t?.redaction_applied ?? redactJwtInAuth(headers['Authorization'] || null).changed
        ),
        execution_origin: 'cloudflare-edge',
        response_summary: redactSummary(json)
      };

      return {
        ok: res.ok,
        status: res.status,
        data: json as T,
        span
      };
    }
  } catch {
    // Fall through to browser WebCrypto fallback
  }

  const fb = await runBrowserFallback(
    path,
    options.body || {},
    headers['Authorization'] || null,
    options.sessionId
  );
  const traceParts = traceparent.split('-');
  const authRed = redactJwtInAuth(headers['Authorization'] || null);
  const span: ObservabilitySpan = {
    id: `span_${randomHex(5)}`,
    traceparent,
    trace_id: traceParts[1],
    span_id: traceParts[2],
    parent_span_id: '0000000000000000',
    session_id: options.sessionId,
    method: 'POST',
    path,
    status: fb.status,
    latency_ms: Math.max(1, Math.round(performance.now() - start)),
    timestamp: new Date().toISOString(),
    otlp_export: 'in-lab-only',
    redacted_auth_header: authRed.redacted,
    redaction_applied: authRed.changed,
    execution_origin: 'browser-webcrypto-fallback',
    response_summary: redactSummary(fb.data)
  };

  return {
    ok: fb.status >= 200 && fb.status < 300,
    status: fb.status,
    data: fb.data as unknown as T,
    span
  };
}
