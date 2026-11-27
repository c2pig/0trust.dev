import { redactJwtSignatures } from '../_telemetry.ts';

interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface ResetAdminEnv {
  STATE_KV?: KVNamespace;
  RESET_WEBHOOK_SECRET?: string;
  GCP_PROJECT_ID?: string;
  GCP_SERVICE_ACCOUNT_JSON?: string;
  GCP_ACCESS_TOKEN?: string;
  FIRESTORE_COLLECTION?: string;
}

interface GcpServiceAccountCredentials {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const EPOCH_TTL_SECONDS = 604800; // 7 days

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  if (!a || !b) {
    return false;
  }
  const encoder = new TextEncoder();
  const [aDigest, bDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b))
  ]);
  const aBytes = new Uint8Array(aDigest);
  const bBytes = new Uint8Array(bDigest);
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

function getNextSundayUtcIso(now = new Date()): string {
  const next = new Date(now.getTime());
  next.setUTCHours(0, 0, 0, 0);
  const day = next.getUTCDay();
  const daysUntilSunday = day === 0 ? 7 : 7 - day;
  next.setUTCDate(next.getUTCDate() + daysUntilSunday);
  return next.toISOString();
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

function base64UrlEncodeBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlEncodeJson(value: unknown): string {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(value)));
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function mintGcpAccessToken(sa: GcpServiceAccountCredentials): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const tokenUri = sa.token_uri || DEFAULT_TOKEN_URI;

  const headerB64 = base64UrlEncodeJson({ alg: 'RS256', typ: 'JWT' });
  const claimB64 = base64UrlEncodeJson({
    iss: sa.client_email,
    scope: FIRESTORE_SCOPE,
    aud: tokenUri,
    iat: nowSec,
    exp: nowSec + 3600
  });
  const signingInput = `${headerB64}.${claimB64}`;

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );

  const assertion = `${signingInput}.${base64UrlEncodeBytes(new Uint8Array(signature))}`;
  const tokenRes = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    }).toString()
  });

  if (!tokenRes.ok) {
    throw new Error(`GCP OAuth2 token exchange failed (${tokenRes.status})`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('GCP OAuth2 response missing access_token');
  }
  return tokenData.access_token;
}

async function resolveGcpAccessToken(env: ResetAdminEnv): Promise<string | null> {
  if (!env.GCP_PROJECT_ID) {
    return null;
  }
  if (env.GCP_ACCESS_TOKEN) {
    return env.GCP_ACCESS_TOKEN;
  }
  if (env.GCP_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(env.GCP_SERVICE_ACCOUNT_JSON) as GcpServiceAccountCredentials;
    if (!parsed.client_email || !parsed.private_key) {
      throw new Error('Invalid GCP service account JSON');
    }
    return mintGcpAccessToken(parsed);
  }
  return null;
}

async function writeFirestoreKvDoc(options: {
  projectId: string;
  collection: string;
  docId: string;
  accessToken: string;
  value: string;
  updatedAtIso: string;
  expireAtIso: string | null;
}): Promise<void> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(options.projectId)}/databases/(default)/documents/${encodeURIComponent(options.collection)}/${encodeURIComponent(options.docId)}`;
  const body = {
    fields: {
      value: { stringValue: options.value },
      expireAt: options.expireAtIso ? { timestampValue: options.expireAtIso } : { nullValue: null },
      updatedAt: { timestampValue: options.updatedAtIso },
      labSlug: { stringValue: 'hub' }
    }
  };

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${options.accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    throw new Error(`Firestore document write failed (${res.status})`);
  }
}

export async function onRequestPost(context: {
  request: Request;
  env: ResetAdminEnv;
}): Promise<Response> {
  const expectedSecret = context.env.RESET_WEBHOOK_SECRET;
  if (!expectedSecret) {
    return jsonResponse({ error: 'RESET_WEBHOOK_SECRET is not configured on edge runtime' }, 500);
  }

  const authHeader = context.request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token || !(await constantTimeEqual(token, expectedSecret))) {
    return jsonResponse({ error: 'Unauthorized: Invalid reset webhook token' }, 401);
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const epochExpireIso = new Date(now.getTime() + EPOCH_TTL_SECONDS * 1000).toISOString();

  const canonicalBaseline = {
    reset_at_utc: nowIso,
    next_weekly_reset_utc: getNextSundayUtcIso(now),
    reset_reason: 'SCHEDULED_WEEKLY_CANONICAL_RESET',
    selected_order_id: 'ORD-1042',
    covered_kv_prefixes: [
      'playground:v1:',
      'lab1:',
      'lab2:',
      'lab3:',
      'lab4:',
      'lab5:',
      'lab6:',
      'lab7:',
      'lab8:',
      'lab9:'
    ],
    erp_records_status: {
      'ORD-1042': 'BLOCKED',
      'ORD-1049': 'BLOCKED',
      'ORD-2015': 'BLOCKED',
      'ORD-3088': 'BLOCKED',
      'ORD-4012': 'BLOCKED',
      'ORD-5004': 'BLOCKED'
    }
  };

  const baselineJson = JSON.stringify(canonicalBaseline);
  const epochJson = JSON.stringify({
    reset_at_utc: nowIso,
    prefixes: canonicalBaseline.covered_kv_prefixes
  });

  let firestoreUpdated = false;
  if (
    context.env.GCP_PROJECT_ID &&
    (context.env.GCP_ACCESS_TOKEN || context.env.GCP_SERVICE_ACCOUNT_JSON)
  ) {
    try {
      const accessToken = await resolveGcpAccessToken(context.env);
      if (accessToken) {
        const collection = context.env.FIRESTORE_COLLECTION || 'kv_state';
        await writeFirestoreKvDoc({
          projectId: context.env.GCP_PROJECT_ID,
          collection,
          docId: 'hub:playground%3Av1%3Acanonical',
          accessToken,
          value: baselineJson,
          updatedAtIso: nowIso,
          expireAtIso: null
        });
        await writeFirestoreKvDoc({
          projectId: context.env.GCP_PROJECT_ID,
          collection,
          docId: 'hub:playground%3Av1%3Areset-epoch',
          accessToken,
          value: epochJson,
          updatedAtIso: nowIso,
          expireAtIso: epochExpireIso
        });
        firestoreUpdated = true;
      }
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Unknown Firestore error';
      const sanitizedMessage = redactJwtSignatures(rawMessage)
        .redacted.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer ***REDACTED***')
        .replace(/-----BEGIN [A-Z ]+-----[\s\S]*?-----END [A-Z ]+-----/g, '***REDACTED_PEM***');
      console.error('[admin/reset] Firestore canonical reset write failed:', sanitizedMessage);
      return jsonResponse({ error: 'Firestore canonical reset write failed' }, 502);
    }
  }

  let kvUpdated = false;
  if (context.env.STATE_KV) {
    await context.env.STATE_KV.put('playground:v1:canonical', baselineJson);
    await context.env.STATE_KV.put('playground:v1:reset-epoch', epochJson, {
      expirationTtl: EPOCH_TTL_SECONDS
    });
    kvUpdated = true;
  }

  const storageMode =
    firestoreUpdated && kvUpdated
      ? 'firestore+kv'
      : firestoreUpdated
        ? 'firestore'
        : kvUpdated
          ? 'kv'
          : 'dry-run';

  return jsonResponse({
    status: 'RESET_COMPLETE',
    firestore_updated: firestoreUpdated,
    kv_updated: kvUpdated,
    storage_mode: storageMode,
    baseline: canonicalBaseline
  });
}
