interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

interface Env {
  STATE_KV?: KVNamespace;
  RESET_WEBHOOK_SECRET?: string;
}

function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) {
    return false;
  }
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

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const expectedSecret = context.env.RESET_WEBHOOK_SECRET;
  if (!expectedSecret) {
    return jsonResponse({ error: 'RESET_WEBHOOK_SECRET is not configured on edge runtime' }, 500);
  }

  const authHeader = context.request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token || !constantTimeEqual(token, expectedSecret)) {
    return jsonResponse({ error: 'Unauthorized: Invalid reset webhook token' }, 401);
  }

  const now = new Date();
  const canonicalBaseline = {
    reset_at_utc: now.toISOString(),
    next_weekly_reset_utc: getNextSundayUtcIso(now),
    reset_reason: 'SCHEDULED_WEEKLY_CANONICAL_RESET',
    selected_order_id: 'ORD-1042',
    covered_kv_prefixes: ['playground:v1:', 'lab1:', 'lab2:', 'lab3:', 'lab4:', 'lab5:', 'lab6:', 'lab7:', 'lab8:', 'lab9:'],
    erp_records_status: {
      'ORD-1042': 'BLOCKED',
      'ORD-1049': 'BLOCKED',
      'ORD-2015': 'BLOCKED',
      'ORD-3088': 'BLOCKED',
      'ORD-4012': 'BLOCKED',
      'ORD-5004': 'BLOCKED'
    }
  };

  if (context.env.STATE_KV) {
    await context.env.STATE_KV.put('playground:v1:canonical', JSON.stringify(canonicalBaseline));
    await context.env.STATE_KV.put(
      'playground:v1:reset-epoch',
      JSON.stringify({ reset_at_utc: now.toISOString(), prefixes: canonicalBaseline.covered_kv_prefixes }),
      { expirationTtl: 604800 }
    );
  }

  return jsonResponse({
    status: 'RESET_COMPLETE',
    kv_updated: Boolean(context.env.STATE_KV),
    baseline: canonicalBaseline
  });
}
