import assert from 'node:assert/strict';
import type { Hono } from 'hono';
import {
  DEFAULT_MAX_JSON_BODY_BYTES,
  parseHardenedJsonRequest
} from './runtime.js';
import { MemoryStateStore, type StateStore } from './stateStore.js';

export function createMockStateStore(options?: {
  labSlug?: string;
  nowFn?: () => number;
  maxEntries?: number;
}): MemoryStateStore {
  return new MemoryStateStore({
    labSlug: options?.labSlug ?? 'test-lab',
    nowFn: options?.nowFn,
    maxEntries: options?.maxEntries
  });
}

export const createTestKv = createMockStateStore;

export const parseHardenedLabRequest = parseHardenedJsonRequest;

export interface CapturedOtlpRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export async function withCapturedOtlpFetch<T>(
  run: (calls: CapturedOtlpRequest[]) => Promise<T>
): Promise<T> {
  const originalFetch = globalThis.fetch;
  const calls: CapturedOtlpRequest[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const hdrs = new Headers(init?.headers);
    const headerMap: Record<string, string> = {};
    hdrs.forEach((v, k) => {
      headerMap[k.toLowerCase()] = v;
    });
    calls.push({
      url,
      headers: headerMap,
      body: JSON.parse(String(init?.body || '{}')) as Record<string, unknown>
    });
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  try {
    return await run(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

export async function assertFailClosedRouterSecret(options: {
  createApp: (opts: {
    env: { ENVIRONMENT: string; LAB_ROUTER_SECRET?: string };
    kv: StateStore;
  }) => Hono;
  apiPath: string;
  method?: string;
  routerSecret?: string;
  body?: string;
  headers?: Record<string, string>;
  labSlug?: string;
}): Promise<void> {
  const method = options.method ?? 'POST';
  const routerSecret = options.routerSecret ?? 'test-router-secret';
  const kv = createMockStateStore({ labSlug: options.labSlug ?? 'test-lab' });

  // 1. Missing LAB_ROUTER_SECRET in production must fail closed
  const noSecretApp = options.createApp({
    env: { ENVIRONMENT: 'production' },
    kv
  });
  const healthRes = await noSecretApp.fetch(new Request('http://localhost/healthz'));
  assert.equal(healthRes.status, 200);

  const missingSecretRes = await noSecretApp.fetch(
    new Request(`http://localhost${options.apiPath}`, {
      method,
      headers: options.headers,
      body: method !== 'GET' && method !== 'HEAD' ? options.body : undefined
    })
  );
  assert.equal(missingSecretRes.status, 403);
  assert.deepEqual(await missingSecretRes.json(), { error: 'FORBIDDEN_DIRECT_ORIGIN' });

  // 2. Wrong secret must fail closed
  const securedApp = options.createApp({
    env: { ENVIRONMENT: 'production', LAB_ROUTER_SECRET: routerSecret },
    kv
  });
  const wrongSecretRes = await securedApp.fetch(
    new Request(`http://localhost${options.apiPath}`, {
      method,
      headers: {
        ...(options.headers ?? {}),
        'x-lab-router-secret': 'wrong-secret'
      },
      body: method !== 'GET' && method !== 'HEAD' ? options.body : undefined
    })
  );
  assert.equal(wrongSecretRes.status, 403);
  assert.deepEqual(await wrongSecretRes.json(), { error: 'FORBIDDEN_DIRECT_ORIGIN' });

  // 3. Valid secret must pass the router-secret gate (not 403 FORBIDDEN_DIRECT_ORIGIN)
  const validSecretRes = await securedApp.fetch(
    new Request(`http://localhost${options.apiPath}`, {
      method,
      headers: {
        ...(options.headers ?? {}),
        'x-lab-router-secret': routerSecret
      },
      body: method !== 'GET' && method !== 'HEAD' ? options.body : undefined
    })
  );
  if (validSecretRes.status === 403) {
    const payload = (await validSecretRes.clone().json().catch(() => null)) as {
      error?: string;
    } | null;
    assert.notEqual(payload?.error, 'FORBIDDEN_DIRECT_ORIGIN');
  }
}

export async function assertHardenedJsonEndpoint(options: {
  handler: (request: Request) => Promise<Response>;
  url?: string;
  maxBytes?: number;
}): Promise<void> {
  const url = options.url ?? 'https://lab.0trust.dev/api/example/action';
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_JSON_BODY_BYTES;

  const oversized = JSON.stringify({
    session_id: 's1',
    padding: 'x'.repeat(maxBytes + 1)
  });
  const res413 = await options.handler(
    new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: oversized
    })
  );
  assert.equal(res413.status, 413);

  const res400Json = await options.handler(
    new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': 's1' },
      body: '{"broken": '
    })
  );
  assert.equal(res400Json.status, 400);

  const res400Session = await options.handler(
    new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ping' })
    })
  );
  assert.equal(res400Session.status, 400);
}
