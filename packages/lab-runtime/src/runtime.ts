import { createHash, timingSafeEqual } from 'node:crypto';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import {
  onRequest as observabilityMiddleware,
  type EdgeMiddlewareEnv
} from './middleware.js';
import { verifyRouterAuth } from './routerToken.js';
import { createStateStore, type StateStore } from './stateStore.js';

export interface BaseCloudRunEnv extends EdgeMiddlewareEnv {
  STATE_KV?: StateStore;
  LAB_SLUG?: string;
  ROUTER_TOKEN_AUDIENCE?: string;
  LAB_ROUTER_SECRET?: string;
  ROUTER_JWKS_URL?: string;
  ROUTER_TOKEN_ISSUER?: string;
  FIRESTORE_COLLECTION?: string;
}

export type PagesHandler<TEnv extends BaseCloudRunEnv = BaseCloudRunEnv> = (context: {
  request: Request;
  env: TEnv;
}) => Promise<Response>;

export type WrappedRouteHandler = (c: { req: { raw: Request } }) => Promise<Response>;

export interface CreateBaseLabAppOptions<TEnv extends BaseCloudRunEnv = BaseCloudRunEnv> {
  labSlug: string;
  env?: TEnv;
  kv?: StateStore;
  stateStore?: StateStore;
  extraEnv?: Partial<TEnv>;
  registerRoutes: (
    app: Hono,
    wrap: (handler: PagesHandler<TEnv>) => WrappedRouteHandler,
    runtimeEnv: TEnv
  ) => void;
}

export interface StartLabServerOptions {
  port?: number;
  hostname?: string;
  labName?: string;
}

export const DEFAULT_MAX_JSON_BODY_BYTES = 64 * 1024;

export async function parseHardenedJsonRequest(
  request: Request,
  options: { maxBytes?: number; requireSessionId?: boolean } = {}
): Promise<
  | { ok: true; sessionId: string; body: Record<string, unknown> }
  | { ok: false; response: Response }
> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_JSON_BODY_BYTES;
  const requireSessionId = options.requireSessionId ?? true;

  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > maxBytes) {
    return {
      ok: false,
      response: Response.json(
        { error: 'PAYLOAD_TOO_LARGE', max_bytes: maxBytes },
        { status: 413 }
      )
    };
  }

  let parsed: unknown;
  try {
    parsed = raw ? JSON.parse(raw) : {};
  } catch {
    return {
      ok: false,
      response: Response.json({ error: 'INVALID_JSON' }, { status: 400 })
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      response: Response.json({ error: 'INVALID_JSON_OBJECT' }, { status: 400 })
    };
  }

  const record = parsed as Record<string, unknown>;
  const headerSession = request.headers.get('x-session-id')?.trim();
  const bodySession =
    typeof record.session_id === 'string'
      ? record.session_id.trim()
      : typeof record.sessionId === 'string'
        ? record.sessionId.trim()
        : '';
  const sessionId = headerSession || bodySession;

  if (requireSessionId && !sessionId) {
    return {
      ok: false,
      response: Response.json({ error: 'MISSING_SESSION_ID' }, { status: 400 })
    };
  }

  return { ok: true, sessionId, body: record };
}

export function verifyRouterSecret(
  provided: string | null | undefined,
  expected: string | undefined
): boolean {
  if (!provided || !expected) {
    return false;
  }
  const providedDigest = createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

export function createBaseLabApp<TEnv extends BaseCloudRunEnv = BaseCloudRunEnv>(
  options: CreateBaseLabAppOptions<TEnv>
): Hono {
  const app = new Hono();

  const defaultBaseEnv: BaseCloudRunEnv = {
    ENVIRONMENT:
      process.env.ENVIRONMENT || (process.env.K_SERVICE ? 'production' : 'development'),
    LAB_SLUG: process.env.LAB_SLUG || options.labSlug,
    ROUTER_TOKEN_AUDIENCE: process.env.ROUTER_TOKEN_AUDIENCE,
    LAB_ROUTER_SECRET: process.env.LAB_ROUTER_SECRET,
    ROUTER_JWKS_URL: process.env.ROUTER_JWKS_URL,
    ROUTER_TOKEN_ISSUER: process.env.ROUTER_TOKEN_ISSUER,
    FIRESTORE_COLLECTION: process.env.FIRESTORE_COLLECTION || 'kv_state',
    OTEL_SERVICE_NAME: process.env.OTEL_SERVICE_NAME,
    OTLP_ENDPOINT: process.env.OTLP_ENDPOINT,
    OTLP_AUTH_HEADER: process.env.OTLP_AUTH_HEADER
  };

  const baseEnv: TEnv =
    options.env ??
    ({
      ...defaultBaseEnv,
      ...(options.extraEnv ?? {})
    } as TEnv);

  const labSlug = baseEnv.LAB_SLUG || options.labSlug;
  const store =
    options.stateStore ??
    options.kv ??
    baseEnv.STATE_KV ??
    createStateStore({
      labSlug,
      collectionName: baseEnv.FIRESTORE_COLLECTION || 'kv_state'
    });

  const runtimeEnv: TEnv = {
    ...baseEnv,
    STATE_KV: store
  };

  // Cloud Run startup/liveness probe — exempt from X-Lab-Router-Secret, no Firestore/secret access
  app.get('/healthz', (c) => {
    return c.json({ ok: true, lab: labSlug }, 200);
  });

  // Fail-closed router authentication on all /api/* routes (accepts signed X-Lab-Router-Token or legacy X-Lab-Router-Secret during transition)
  app.use('/api/*', async (c, next) => {
    const expectedSecret = baseEnv.LAB_ROUTER_SECRET;
    const mustEnforce =
      Boolean(process.env.K_SERVICE) ||
      baseEnv.ENVIRONMENT !== 'development' ||
      Boolean(expectedSecret) ||
      Boolean(baseEnv.ROUTER_JWKS_URL);

    if (mustEnforce) {
      const auth = await verifyRouterAuth({
        headers: c.req.raw.headers,
        labSlug: baseEnv.ROUTER_TOKEN_AUDIENCE || options.labSlug,
        expectedSecret,
        jwksUrl: baseEnv.ROUTER_JWKS_URL,
        expectedIssuer: baseEnv.ROUTER_TOKEN_ISSUER
      });
      if (!auth.ok) {
        return c.json({ error: 'FORBIDDEN_DIRECT_ORIGIN' }, 403);
      }
    }

    await next();
  });

  const wrap = (handler: PagesHandler<TEnv>): WrappedRouteHandler => {
    return async (c: { req: { raw: Request } }): Promise<Response> => {
      const pendingExports: Promise<unknown>[] = [];
      const response = await observabilityMiddleware({
        request: c.req.raw,
        env: runtimeEnv,
        next: () => handler({ request: c.req.raw, env: runtimeEnv }),
        waitUntil: (promise: Promise<unknown>) => {
          pendingExports.push(
            promise.catch(() => {
              // Non-blocking background OTLP export; never crash request or process
            })
          );
        }
      });

      // Cloud Run throttles CPU after response unless background OTLP exports are boundedly flushed
      if (pendingExports.length > 0 && runtimeEnv.OTLP_ENDPOINT) {
        const parsedFlushMs = Number(process.env.OTLP_FLUSH_TIMEOUT_MS || 300);
        const flushTimeoutMs =
          Number.isFinite(parsedFlushMs) && parsedFlushMs > 0 ? parsedFlushMs : 300;
        await Promise.race([
          Promise.allSettled(pendingExports),
          new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, flushTimeoutMs);
            timer.unref?.();
          })
        ]);
      }

      return response;
    };
  };

  options.registerRoutes(app, wrap, runtimeEnv);

  return app;
}

export function startLabServer(
  appOrFactory: Hono | (() => Hono),
  options: StartLabServerOptions = {}
) {
  const app = typeof appOrFactory === 'function' ? appOrFactory() : appOrFactory;
  const port = options.port ?? Number(process.env.PORT || process.env.API_PORT || 8080);
  const hostname = options.hostname ?? '0.0.0.0';
  const labName = options.labName ?? (process.env.LAB_SLUG || 'api');

  const server = serve(
    {
      fetch: app.fetch,
      port,
      hostname
    },
    (info) => {
      console.log(
        `[0trust-lab-${labName}] Cloud Run API listening on http://${hostname}:${info.port}`
      );
    }
  );

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;

    const forceExitTimer = setTimeout(() => {
      process.exit(0);
    }, 5000);
    forceExitTimer.unref?.();

    (server as { closeIdleConnections?: () => void }).closeIdleConnections?.();
    server.close(() => {
      clearTimeout(forceExitTimer);
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  return server;
}
