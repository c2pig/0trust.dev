import {
  buildOtlpTracePayload,
  postOtlpPayload,
  randomHex,
  ROUTER_TRACEPARENT_HEADER,
  sanitizeErrorMessage,
  type OtlpEnv
} from './telemetry.js';

/**
 * Outbound dependency tracing. A client span (kind 3) is emitted around each call
 * to an external system so Tempo can draw it as a service graph edge. Only a fixed
 * peer name, method, status and duration are recorded: never URLs, headers or bodies.
 */
export const TRACE_PEERS = [
  'kms',
  'dlp',
  'secretmanager',
  'gcs',
  'servicenow',
  'tines',
  'vertex-ai',
  'ai-gateway',
  'mcp-gateway',
  'mcp-erp',
  'r2'
] as const;
const INTERNAL_PEERS: ReadonlySet<string> = new Set(['mcp-gateway', 'mcp-erp']);
export type TracePeer = (typeof TRACE_PEERS)[number];

export interface TraceContext {
  traceId: string;
  /** Span id of the active server span. Client spans become its children. */
  parentSpanId: string;
  serviceName: string;
  env: OtlpEnv;
  waitUntil?: (promise: Promise<unknown>) => void;
}

interface AlsLike<T> {
  run<R>(store: T, fn: () => R): R;
  getStore(): T | undefined;
}

let storage: AlsLike<TraceContext> | undefined;
try {
  const specifier = 'node:async_hooks';
  const mod = (await import(/* @vite-ignore */ specifier)) as {
    AsyncLocalStorage: new () => AlsLike<TraceContext>;
  };
  storage = new mod.AsyncLocalStorage();
} catch {
  // Runtime without AsyncLocalStorage: tracedFetch falls back to a plain fetch.
}

export function runWithTraceContext<R>(ctx: TraceContext, fn: () => R): R {
  return storage ? storage.run(ctx, fn) : fn();
}

export function getTraceContext(): TraceContext | undefined {
  return storage?.getStore();
}

export interface TracedFetchOptions {
  fetchImpl?: typeof fetch;
  /** Override the context (tests, background jobs). Defaults to the active request. */
  context?: TraceContext;
  /** Operation label such as "sign" or "inspect". Fixed values only. */
  operation?: string;
}

export async function tracedFetch(
  peer: TracePeer,
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
  options: TracedFetchOptions = {}
): Promise<Response> {
  const doFetch = options.fetchImpl ?? fetch;
  const ctx = options.context ?? getTraceContext();
  if (!ctx || !ctx.env.OTLP_ENDPOINT?.trim()) {
    return doFetch(input, init);
  }

  const startMs = Date.now();
  const startPerf = performance.now();
  const spanId = randomHex(8);
  if (INTERNAL_PEERS.has(peer)) {
    // Our own services: forward the client span id so the callee's server span becomes its child.
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set('traceparent', `00-${ctx.traceId}-${spanId}-01`);
    // Cloud Run rewrites traceparent; services read this copy first (see readTraceparent).
    headers.set(ROUTER_TRACEPARENT_HEADER, `00-${ctx.traceId}-${spanId}-01`);
    init = { ...init, headers };
  }
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
  let status = 0;
  let errorMessage: string | undefined;
  try {
    const res = await doFetch(input, init);
    status = res.status;
    return res;
  } catch (err) {
    status = 599;
    errorMessage = sanitizeErrorMessage(err);
    throw err;
  } finally {
    const endMs = Date.now();
    const payload = buildOtlpTracePayload({
      serviceName: ctx.serviceName,
      environment: ctx.env.ENVIRONMENT,
      scopeName: '@c2pig/lab-runtime/tracing',
      traceId: ctx.traceId,
      spanId,
      parentSpanId: ctx.parentSpanId,
      method,
      path: `/${peer}${options.operation ? `/${options.operation}` : ''}`,
      status,
      latencyMs: Math.max(1, Math.round(performance.now() - startPerf)),
      sessionId: 'n/a',
      redactionApplied: false,
      startUnixNano: `${startMs}000000`,
      endUnixNano: `${endMs}000000`,
      kind: 3,
      peerService: peer,
      errorMessage
    });
    const job = postOtlpPayload(ctx.env, '/v1/traces', payload);
    if (typeof ctx.waitUntil === 'function') ctx.waitUntil(job);
    else void job;
  }
}

/** Returns a fetch-compatible function bound to a peer, for classes that accept an injected fetch. */
export function peerFetch(
  peer: TracePeer,
  fetchImpl: typeof fetch = fetch,
  operation?: string
): typeof fetch {
  return ((input, init) => tracedFetch(peer, input, init, { fetchImpl, operation })) as typeof fetch;
}

interface ModuleSpanInput {
  ctx: TraceContext;
  module: string;
  caller: string;
  callee: string;
  clientSpanId: string;
  serverSpanId: string;
  startMs: number;
  startPerf: number;
  status: number;
  errorMessage?: string;
}

function emitModuleSpans(m: ModuleSpanInput): void {
  const { ctx } = m;
  const endNano = `${Date.now()}000000`;
  const startNano = `${m.startMs}000000`;
  const latencyMs = Math.max(1, Math.round(performance.now() - m.startPerf));
  const base = {
    environment: ctx.env.ENVIRONMENT,
    scopeName: '@c2pig/lab-runtime/tracing',
    traceId: ctx.traceId,
    method: 'CALL',
    path: `/${m.module}`,
    status: m.status,
    latencyMs,
    sessionId: 'n/a',
    redactionApplied: false,
    startUnixNano: startNano,
    endUnixNano: endNano,
    errorMessage: m.errorMessage
  };
  const clientPayload = buildOtlpTracePayload({
    ...base, serviceName: m.caller, spanId: m.clientSpanId, parentSpanId: ctx.parentSpanId, kind: 3, peerService: m.callee
  });
  const serverPayload = buildOtlpTracePayload({
    ...base, serviceName: m.callee, spanId: m.serverSpanId, parentSpanId: m.clientSpanId, kind: 2
  });
  const job = Promise.all([
    postOtlpPayload(ctx.env, '/v1/traces', clientPayload),
    postOtlpPayload(ctx.env, '/v1/traces', serverPayload)
  ]);
  if (typeof ctx.waitUntil === 'function') ctx.waitUntil(job);
  else void job;
}

function startModule(module: string, context?: TraceContext) {
  const ctx = context ?? getTraceContext();
  if (!ctx || !ctx.env.OTLP_ENDPOINT?.trim()) return null;
  const caller = ctx.serviceName;
  const callee = `${ctx.serviceName.split('.')[0]}.${module}`;
  return { ctx, caller, callee, clientSpanId: randomHex(8), serverSpanId: randomHex(8), startMs: Date.now(), startPerf: performance.now() };
}

/**
 * Module-level nodes. withModule wraps a call into an internal module (broker, ledger, approval ...) with a
 * client span from the caller and a server span for the module, so Tempo draws caller -> module edges and
 * outbound calls made inside the module (tracedFetch) are attributed to it. Module names are fixed, short
 * identifiers chosen by the lab, never request data. Without an active trace context it just runs fn.
 */
export async function withModule<T>(
  module: string,
  fn: () => Promise<T> | T,
  options: { context?: TraceContext } = {}
): Promise<T> {
  const m = startModule(module, options.context);
  if (!m) return fn();
  let status = 200;
  let errorMessage: string | undefined;
  try {
    return await runWithTraceContext({ ...m.ctx, serviceName: m.callee, parentSpanId: m.serverSpanId }, async () => fn());
  } catch (err) {
    status = 500;
    errorMessage = sanitizeErrorMessage(err);
    throw err;
  } finally {
    emitModuleSpans({ ...m, module, status, errorMessage });
  }
}

/** Synchronous variant of withModule for plain functions (detection rules, scanners). Same spans, same rules. */
export function withModuleSync<T>(
  module: string,
  fn: () => T,
  options: { context?: TraceContext } = {}
): T {
  const m = startModule(module, options.context);
  if (!m) return fn();
  let status = 200;
  let errorMessage: string | undefined;
  try {
    return runWithTraceContext({ ...m.ctx, serviceName: m.callee, parentSpanId: m.serverSpanId }, fn);
  } catch (err) {
    status = 500;
    errorMessage = sanitizeErrorMessage(err);
    throw err;
  } finally {
    emitModuleSpans({ ...m, module, status, errorMessage });
  }
}
