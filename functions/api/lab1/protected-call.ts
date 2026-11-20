import { createIdpAdapter, type Lab1Env } from '../lib/idpAdapter';
import {
  extractBearerToken,
  sanitizeSessionId,
  verifyLab1Jwt
} from '../lib/lab1Crypto';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestPost(context: {
  request: Request;
  env: Lab1Env;
}): Promise<Response> {
  const token = extractBearerToken(context.request);
  if (!token) {
    return jsonResponse(
      {
        error: 'MISSING_BEARER_TOKEN',
        message: 'Authorization: Bearer <jit_jwt> header is required.'
      },
      401
    );
  }

  let body: { action?: string; simulate_expired?: boolean; sessionId?: string } = {};
  try {
    body = (await context.request.json()) as {
      action?: string;
      simulate_expired?: boolean;
      sessionId?: string;
    };
  } catch {
    // Optional JSON body
  }

  // 1. Validate JWT signature
  const verified = await verifyLab1Jwt(token, context.env.LAB1_JWT_SECRET);
  if (!verified.valid || !verified.decoded) {
    return jsonResponse(
      {
        error: 'INVALID_TOKEN',
        message: verified.error || 'Token signature verification failed.'
      },
      401
    );
  }

  const claims = verified.decoded.payload;
  const nowSec = Math.floor(Date.now() / 1000);
  const sessionId = sanitizeSessionId(
    context.request.headers.get('X-Session-Id') || body.sessionId || claims.sid
  );

  // 2. Check KV Revocation List (CAEP session-revoked)
  const idp = createIdpAdapter(context.env);
  const isJitRevoked = await idp.isJtiRevoked(sessionId, claims.jti);
  const isParentRevoked = claims.elevated_from_jti
    ? await idp.isJtiRevoked(sessionId, claims.elevated_from_jti)
    : false;

  if (isJitRevoked || isParentRevoked) {
    return jsonResponse(
      {
        error: 'TOKEN_REVOKED',
        code: 'CAEP_SESSION_REVOKED',
        jti: claims.jti,
        message:
          'HTTP 401 Revoked: Token rejected by Protected API Gatekeeper because Universal Logout (OpenID CAEP) revoked this session.'
      },
      401
    );
  }

  // 3. Check Expiry (including Fast-Forward 15:00 demo simulation)
  if (body.simulate_expired || claims.exp <= nowSec) {
    return jsonResponse(
      {
        error: 'TOKEN_EXPIRED',
        jti: claims.jti,
        message:
          'HTTP 401 Expired: 15-minute JIT elevation window has elapsed. Standing privilege is zero; re-request JIT in Step 2.'
      },
      401
    );
  }

  // 4. Enforce Elevated Scope (Zero Standing Privilege)
  if (claims.scope !== 'admin:temp' || claims.token_type !== 'jit_elevated') {
    return jsonResponse(
      {
        error: 'INSUFFICIENT_SCOPE',
        message:
          'HTTP 403 Standing Privilege Denied: Base Session Token cannot access privileged treasury APIs. Request a 15m JIT Token in Step 2.'
      },
      403
    );
  }

  return jsonResponse({
    status: 'AUTHORIZED',
    http_status: 200,
    resource: '/api/v1/treasury/wire-approval',
    action: body.action || 'READ_TREASURY_AUDIT_LEDGER',
    actor: claims.email,
    roles: claims.roles,
    scope: claims.scope,
    jti: claims.jti,
    remaining_seconds: Math.max(0, claims.exp - nowSec),
    verified_checks: [
      'WebCrypto HMAC-SHA256 signature valid',
      'Token exp > now (within 15m JIT window)',
      'Scope == admin:temp (JIT elevated)',
      'STATE_KV revocation check: NOT REVOKED'
    ]
  });
}
