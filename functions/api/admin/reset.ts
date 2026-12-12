interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface ResetAdminEnv {
  STATE_KV?: KVNamespace;
  RESET_WEBHOOK_SECRET?: string;
}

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

  // Firestore is written by the weekly-reset workflow with a keyless service account (scripts/reset-firestore.mjs);
  // this edge function holds no GCP credential.
  const firestoreUpdated = false;

  let kvUpdated = false;
  if (context.env.STATE_KV) {
    await context.env.STATE_KV.put('playground:v1:canonical', baselineJson);
    await context.env.STATE_KV.put('playground:v1:reset-epoch', epochJson, {
      expirationTtl: EPOCH_TTL_SECONDS
    });
    kvUpdated = true;
  }

  const storageMode = kvUpdated ? 'kv' : 'dry-run';

  return jsonResponse({
    status: 'RESET_COMPLETE',
    firestore_updated: firestoreUpdated,
    kv_updated: kvUpdated,
    storage_mode: storageMode,
    baseline: canonicalBaseline
  });
}
