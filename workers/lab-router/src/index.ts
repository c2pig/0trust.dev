import { LIVE_LAB_MANIFESTS } from '../../../src/contracts/labManifest.ts';
import { WORKBENCH_CATALOG } from '../../../src/contracts/workbenchCatalog.ts';
import {
  LAB_HOSTS,
  LAB_HOST_ROUTE_SETS,
  routeSetForHost
} from '../../../src/contracts/hosts.ts';
import {
  buildOtlpLogPayload,
  buildOtlpTracePayload,
  parseOrCreateTraceparent,
  postOtlpPayload,
  randomHex,
  redactAuthHeader,
  sanitizeSessionId
} from '../../../functions/api/_telemetry.ts';
import {
  buildLeaseCookieHeader,
  DEFAULT_LEASE_DURATION_MS,
  DEFAULT_MAX_CALLS_PER_DAY,
  DEFAULT_MAX_CALLS_PER_LEASE,
  type DurableObjectNamespaceLike,
  extractCookieValue,
  getLeaseCookieName,
  LabLeaseDO,
  parseLeaseGatedLabs
} from './lease.ts';
import { verifyTurnstileToken } from './turnstile.ts';
import { type AccessJwtIdentity, verifyAccessJwt } from './accessJwt.ts';
import { assessE2eBypass, exportSecurityEvent, turnstileOutcome } from './securitySignals.ts';
import {
  parseRouterSigningKeys,
  signRouterToken
} from '../../../packages/lab-runtime/src/routerToken.ts';

export { LabLeaseDO };

export interface LabRouteTarget {
  slug: string;
  apiPrefix: string;
  pagesOrigin: string;
  cloudRunOrigin?: string;
}

export interface Env {
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  CF_ACCESS_SERVICE_TOKEN_ID?: string;
  CF_ACCESS_SERVICE_TOKEN_SECRET?: string;
  LAB_ROUTER_SECRET?: string;
  LAB_ROUTER_SIGNING_KEY?: string;
  ROUTER_TOKEN_ISSUER?: string;
  OTLP_ENDPOINT?: string;
  OTLP_AUTH_HEADER?: string;
  // Comma separated ASNs the E2E token is expected to come from (default 8075, GitHub-hosted runners on Azure).
  E2E_EXPECTED_ASNS?: string;
  ENVIRONMENT?: string;
  HUB_ORIGIN?: string;
  LAB_LEASE?: DurableObjectNamespaceLike;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  LEASE_GATED_LABS?: string;
  // Client id (not a secret) of the Access service token used by automated E2E tests; its verified JWT skips the lease.
  E2E_SERVICE_TOKEN_CLIENT_ID?: string;
  LEASE_DURATION_SECONDS?: string;
  LEASE_MAX_CALLS?: string;
  LEASE_DAILY_MAX_CALLS?: string;
  // One per lab or workbench: CLOUD_RUN_ORIGIN_<ID in upper snake case>, set in wrangler.toml [vars].
  [cloudRunOrigin: `CLOUD_RUN_ORIGIN_${string}`]: string | undefined;
}

export interface ExecutionContextLike {
  waitUntil?: (promise: Promise<unknown>) => void;
}

export interface ResolvedUpstream {
  url: URL;
  isCloudRun: boolean;
  route: LabRouteTarget;
}

type CloudRunOriginKey = `CLOUD_RUN_ORIGIN_${string}`;

function cloudRunEnvKeyFor(id: string): CloudRunOriginKey {
  return `CLOUD_RUN_ORIGIN_${id.replace(/-/g, '_').toUpperCase()}`;
}

function pagesOriginFor(repo: string): string {
  return `https://${repo.replace(/^c2pig\//, '')}.pages.dev`;
}

interface BaseLabRoute extends Omit<LabRouteTarget, 'cloudRunOrigin'> {
  cloudRunEnvKey: CloudRunOriginKey;
}

/** How long the router waits for a lab origin. Matches Cloud Run's 30 s request timeout so a cold start answers instead of showing a 504. */
export const UPSTREAM_TIMEOUT_MS = 30_000;

const BASE_LAB_ROUTES: BaseLabRoute[] = Object.values(LIVE_LAB_MANIFESTS).map((manifest) => ({
  slug: manifest.id,
  apiPrefix: manifest.apiPrefix,
  pagesOrigin: pagesOriginFor(manifest.repo),
  cloudRunEnvKey: cloudRunEnvKeyFor(manifest.id)
}));

// lab.0trust.dev workbenches come from the hub catalog: one catalog entry plus one
// CLOUD_RUN_ORIGIN_<ID> var in wrangler.toml is all the router needs for a new workbench.
const WORKBENCH_ROUTES: BaseLabRoute[] = WORKBENCH_CATALOG.map((workbench) => ({
  slug: workbench.id,
  apiPrefix: `/api/${workbench.id}`,
  pagesOrigin: pagesOriginFor(workbench.repo),
  cloudRunEnvKey: cloudRunEnvKeyFor(workbench.id)
}));

function normalizeOrigin(value?: string): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) {
    return undefined;
  }
  return trimmed.replace(/\/+$/, '');
}

export function buildLabRoutes(env: Env = {}): LabRouteTarget[] {
  return BASE_LAB_ROUTES.map(({ slug, apiPrefix, pagesOrigin, cloudRunEnvKey }) => ({
    slug,
    apiPrefix,
    pagesOrigin,
    cloudRunOrigin: normalizeOrigin(env[cloudRunEnvKey])
  }));
}

export function buildWorkbenchRoutes(env: Env = {}): LabRouteTarget[] {
  return WORKBENCH_ROUTES.map(({ slug, apiPrefix, pagesOrigin, cloudRunEnvKey }) => ({
    slug,
    apiPrefix,
    pagesOrigin,
    cloudRunOrigin: normalizeOrigin(env[cloudRunEnvKey])
  }));
}

function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export function resolveUpstream(url: URL, routes: LabRouteTarget[]): ResolvedUpstream | null {
  const { pathname, search } = url;

  for (const route of routes) {
    if (pathname === route.apiPrefix || pathname.startsWith(`${route.apiPrefix}/`)) {
      const targetOrigin = route.cloudRunOrigin || route.pagesOrigin;
      return {
        url: new URL(`${pathname}${search}`, targetOrigin),
        isCloudRun: Boolean(route.cloudRunOrigin),
        route
      };
    }
  }

  for (const route of routes) {
    const slugPrefix = `/${route.slug}`;
    if (pathname === slugPrefix || pathname.startsWith(`${slugPrefix}/`)) {
      const strippedPath = (pathname.slice(slugPrefix.length) || '/').replace(/^\/+/, '/');
      if (isApiPath(strippedPath)) {
        const targetOrigin = route.cloudRunOrigin || route.pagesOrigin;
        return {
          url: new URL(`${strippedPath}${search}`, targetOrigin),
          isCloudRun: Boolean(route.cloudRunOrigin),
          route
        };
      }

      return {
        url: new URL(`${strippedPath}${search}`, route.pagesOrigin),
        isCloudRun: false,
        route
      };
    }
  }

  return null;
}

async function exportRouterOtlpTelemetry(
  env: Env,
  details: {
    traceId: string;
    spanId: string;
    parentSpanId?: string;
    method: string;
    pathname: string;
    status: number;
    latencyMs: number;
    sessionId: string;
    labSlug: string;
    upstreamType: 'cloud_run' | 'pages';
    redactionApplied: boolean;
    startUnixNano: string;
    endUnixNano: string;
    errorMessage?: string;
  }
): Promise<void> {
  if (!env.OTLP_ENDPOINT) return;

  const extraAttributes = [
    { key: '0trust.lab_slug', value: { stringValue: details.labSlug } },
    { key: '0trust.upstream_type', value: { stringValue: details.upstreamType } }
  ];

  const tracePayload = buildOtlpTracePayload({
    serviceName: '0trust-lab-router',
    environment: env.ENVIRONMENT,
    scopeName: 'workers/lab-router/src/index.ts',
    scopeVersion: '1.0.0',
    traceId: details.traceId,
    spanId: details.spanId,
    parentSpanId: details.parentSpanId,
    method: details.method,
    path: details.pathname,
    status: details.status,
    latencyMs: details.latencyMs,
    sessionId: details.sessionId,
    redactionApplied: details.redactionApplied,
    startUnixNano: details.startUnixNano,
    endUnixNano: details.endUnixNano,
    extraAttributes,
    errorMessage: details.errorMessage
  });

  const logPayload = buildOtlpLogPayload({
    serviceName: '0trust-lab-router',
    environment: env.ENVIRONMENT,
    scopeName: 'workers/lab-router/src/index.ts',
    scopeVersion: '1.0.0',
    traceId: details.traceId,
    spanId: details.spanId,
    method: details.method,
    path: details.pathname,
    status: details.status,
    latencyMs: details.latencyMs,
    sessionId: details.sessionId,
    redactionApplied: details.redactionApplied,
    endUnixNano: details.endUnixNano,
    extraAttributes,
    errorMessage: details.errorMessage
  });

  await Promise.all([
    postOtlpPayload(env, '/v1/traces', tracePayload),
    postOtlpPayload(env, '/v1/logs', logPayload)
  ]);
}

/**
 * Client span for the upstream call. Pairs with the lab's server span so Tempo
 * draws a router -> lab edge. Records method, status and duration only.
 */
async function exportRouterClientSpan(
  env: Env,
  details: {
    traceId: string;
    spanId: string;
    parentSpanId: string;
    method: string;
    peerService: string;
    status: number;
    latencyMs: number;
    startUnixNano: string;
    endUnixNano: string;
    errorMessage?: string;
  }
): Promise<void> {
  if (!env.OTLP_ENDPOINT) return;
  const payload = buildOtlpTracePayload({
    serviceName: '0trust-lab-router',
    environment: env.ENVIRONMENT,
    scopeName: 'workers/lab-router/src/index.ts',
    scopeVersion: '1.0.0',
    traceId: details.traceId,
    spanId: details.spanId,
    parentSpanId: details.parentSpanId,
    method: details.method,
    path: `/upstream/${details.peerService}`,
    status: details.status,
    latencyMs: details.latencyMs,
    sessionId: 'n/a',
    redactionApplied: false,
    startUnixNano: details.startUnixNano,
    endUnixNano: details.endUnixNano,
    kind: 3,
    peerService: details.peerService,
    errorMessage: details.errorMessage
  });
  await postOtlpPayload(env, '/v1/traces', payload);
}

/**
 * OTEL service.name of each lab's Cloud Run service, as it appears in Tempo. Defaults to zerotrust-lab-<slug>; these
 * labs deploy under a shorter name (GCP name limits), so the router's peer.service must match or the service map
 * shows a second, disconnected node instead of the lab's real one.
 */
const UPSTREAM_SERVICE_NAMES: Record<string, string> = {
  'devsecops-supply-chain': 'zerotrust-lab-devsecops',
  'agent-federated-identity': 'zerotrust-lab-agent-p2p'
};

export function upstreamServiceName(slug: string): string {
  return UPSTREAM_SERVICE_NAMES[slug] ?? `zerotrust-lab-${slug}`;
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function isLabLeaseGated(slug: string, env: Env): boolean {
  const gated = parseLeaseGatedLabs(env.LEASE_GATED_LABS);
  return gated.has('all') || gated.has(slug.toLowerCase());
}

function buildLeaseDoQuery(env: Env): string {
  const durationSec = Number(env.LEASE_DURATION_SECONDS);
  const durationMs =
    Number.isFinite(durationSec) && durationSec > 0
      ? Math.round(durationSec * 1000)
      : DEFAULT_LEASE_DURATION_MS;
  const maxPerLease = Number(env.LEASE_MAX_CALLS) || DEFAULT_MAX_CALLS_PER_LEASE;
  const maxPerDay = Number(env.LEASE_DAILY_MAX_CALLS) || DEFAULT_MAX_CALLS_PER_DAY;
  return `durationMs=${durationMs}&maxPerLease=${maxPerLease}&maxPerDay=${maxPerDay}`;
}

function isLocalDevHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

function isAccessEnforcementEnabled(incomingUrl: URL, env: Env): boolean {
  return (
    !isLocalDevHost(incomingUrl.hostname) &&
    Boolean(env.CF_ACCESS_TEAM_DOMAIN?.trim() && env.CF_ACCESS_AUD?.trim())
  );
}

function isE2eServiceIdentity(identity: AccessJwtIdentity | null, env: Env): boolean {
  const e2eClientId = env.E2E_SERVICE_TOKEN_CLIENT_ID?.trim();
  return Boolean(e2eClientId && identity?.commonName && identity.commonName === e2eClientId);
}

/** Longest a browser keeps the E2E identity from the cookie bridge: the Access JWT's own expiry can only shorten it. */
const E2E_SESSION_MAX_SECONDS = 3600;

function buildE2eSessionCookie(value: string, maxAgeSeconds: number): string {
  return `CF_Authorization=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}

async function handleLeaseEndpoint(
  request: Request,
  incomingUrl: URL,
  env: Env,
  routes: LabRouteTarget[],
  ctx?: ExecutionContextLike
): Promise<Response | null> {
  const match = incomingUrl.pathname.match(/^\/api\/lease\/([a-z0-9-]+)\/(status|acquire|release)$/);
  if (!match) return null;

  let isE2eToken = false;
  if (isAccessEnforcementEnabled(incomingUrl, env)) {
    const identity = await verifyAccessJwt(request, env);
    if (!identity) {
      return jsonResponse(
        {
          error: 'ACCESS_UNAUTHORIZED',
          message: 'Valid Cloudflare Access JWT is required.'
        },
        401
      );
    }
    isE2eToken = isE2eServiceIdentity(identity, env);
  }

  const [, labSlug, action] = match;
  const knownLab = routes.some((r) => r.slug === labSlug);
  if (!knownLab) {
    return jsonResponse({ error: 'UNKNOWN_LAB', lab: labSlug }, 404);
  }

  const gated = isLabLeaseGated(labSlug, env);
  const siteKey = env.TURNSTILE_SITE_KEY?.trim() || '';
  // The verified E2E service token never sees the lease screen: report the gate as disabled
  // so page loads render the lab directly (API calls already skip the lease below).
  if (gated && isE2eToken) {
    // The E2E token skipped the lease screen on a gated lab: record how it was used (CI run id, network).
    const a = assessE2eBypass(request, env);
    exportSecurityEvent(env, ctx, { name: 'e2e.bypass', outcome: 'lease_skipped', severity: a.severity, lab: labSlug, path: incomingUrl.pathname, attrs: { ...a.attrs, 'e2e.surface': 'lease_status' } });
  }
  if (!gated || isE2eToken) {
    return jsonResponse({
      enabled: false,
      lab: labSlug,
      state: 'available',
      turnstileSiteKey: siteKey
    });
  }
  if (!env.LAB_LEASE) {
    return jsonResponse(
      {
        error: 'SERVICE_UNAVAILABLE',
        lab: labSlug,
        message: 'Lab lease coordinator binding is unavailable.'
      },
      503
    );
  }

  const cookieToken = extractCookieValue(
    request.headers.get('Cookie'),
    getLeaseCookieName(labSlug)
  );
  const stub = env.LAB_LEASE.get(env.LAB_LEASE.idFromName(labSlug));
  const query = buildLeaseDoQuery(env);

  if (action === 'status' && request.method === 'GET') {
    const doRes = await stub.fetch(`https://lease.internal/status?${query}`, {
      method: 'GET',
      headers: cookieToken ? { 'X-Lease-Token': cookieToken } : undefined
    });
    const data = (await doRes.json()) as Record<string, unknown>;
    return jsonResponse(
      {
        enabled: true,
        lab: labSlug,
        turnstileSiteKey: siteKey,
        ...data
      },
      doRes.status
    );
  }

  if (action === 'acquire' && request.method === 'POST') {
    let body: { turnstileToken?: string } = {};
    try {
      body = (await request.json()) as { turnstileToken?: string };
    } catch {
      return jsonResponse({ error: 'INVALID_JSON', message: 'Expected JSON body.' }, 400);
    }

    const expectedHostname =
      isLocalDevHost(incomingUrl.hostname) || incomingUrl.hostname in LAB_HOST_ROUTE_SETS
        ? incomingUrl.hostname
        : LAB_HOSTS.lab;
    const turnstileRes = await verifyTurnstileToken({
      secretKey: env.TURNSTILE_SECRET_KEY,
      token: body.turnstileToken,
      remoteIp: request.headers.get('CF-Connecting-IP'),
      expectedAction: `lease_${labSlug.replace(/-/g, '_')}`,
      expectedHostname
    });

    const ts = turnstileOutcome(turnstileRes);
    exportSecurityEvent(env, ctx, { name: 'turnstile.lease', outcome: ts.outcome, reason: ts.reason, severity: ts.outcome === 'pass' ? 'info' : 'warn', lab: labSlug, path: incomingUrl.pathname });
    if (!turnstileRes.ok) {
      return jsonResponse(
        {
          error: turnstileRes.errorCode || 'TURNSTILE_VERIFICATION_FAILED',
          errorCodes: turnstileRes.errorCodes,
          message: 'Human verification failed. Please complete the Turnstile challenge and try again.'
        },
        403
      );
    }

    const doRes = await stub.fetch(`https://lease.internal/acquire?${query}&lab=${encodeURIComponent(labSlug)}`, {
      method: 'POST'
    });
    const data = (await doRes.json()) as Record<string, unknown>;
    if (!doRes.ok || typeof data.ownerToken !== 'string') {
      return jsonResponse({ enabled: true, lab: labSlug, ...data }, doRes.status);
    }

    const durationSec =
      typeof data.durationSec === 'number'
        ? data.durationSec
        : Math.ceil(DEFAULT_LEASE_DURATION_MS / 1000);
    exportSecurityEvent(env, ctx, { name: 'lease.started', outcome: 'acquired', severity: 'info', lab: labSlug, attrs: { 'lease.id': typeof data.leaseId === 'string' ? data.leaseId : undefined, 'lease.limit_s': durationSec } });
    const setCookie = buildLeaseCookieHeader(labSlug, data.ownerToken, durationSec);
    const { ownerToken: _redacted, ...publicPayload } = data;
    return jsonResponse(
      {
        enabled: true,
        lab: labSlug,
        ...publicPayload
      },
      200,
      { 'Set-Cookie': setCookie }
    );
  }

  if (action === 'release' && request.method === 'POST') {
    const doRes = await stub.fetch(`https://lease.internal/release?${query}`, {
      method: 'POST',
      headers: cookieToken ? { 'X-Lease-Token': cookieToken } : undefined
    });
    const data = (await doRes.json()) as Record<string, unknown>;
    const extraHeaders =
      data.released === true
        ? { 'Set-Cookie': buildLeaseCookieHeader(labSlug, '', 0) }
        : undefined;
    return jsonResponse(
      {
        enabled: true,
        lab: labSlug,
        ...data
      },
      doRes.status,
      extraHeaders
    );
  }

  return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
}

export default {
  async fetch(request: Request, env: Env = {}, ctx?: ExecutionContextLike): Promise<Response> {
    const startMs = Date.now();
    const startPerf = performance.now();
    const incomingUrl = new URL(request.url);

    const hubOrigin = (env.HUB_ORIGIN || 'https://0trust.dev').replace(/\/+$/, '');
    const isHubPath =
      incomingUrl.pathname === '/' ||
      incomingUrl.pathname === '' ||
      incomingUrl.pathname.startsWith('/assets/') ||
      incomingUrl.pathname === '/favicon.ico' ||
      incomingUrl.pathname === '/robots.txt' ||
      incomingUrl.pathname === '/sitemap.xml' ||
      incomingUrl.pathname === '/vite.svg';

    if (isHubPath) {
      const targetPath = incomingUrl.pathname || '/';
      const hubUrl = `${hubOrigin}${targetPath}${incomingUrl.search}`;
      return fetch(hubUrl, {
        method: request.method,
        redirect: 'manual'
      });
    }

    if (incomingUrl.pathname === '/.well-known/router-jwks.json') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      const rawKey = env.LAB_ROUTER_SIGNING_KEY?.trim();
      const keys = rawKey ? parseRouterSigningKeys(rawKey).publicJwks : [];
      return new Response(request.method === 'HEAD' ? null : JSON.stringify({ keys }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }

    const traceInfo = parseOrCreateTraceparent(request.headers.get('traceparent'));
    const routes =
      routeSetForHost(incomingUrl.hostname) === 'workbench'
        ? buildWorkbenchRoutes(env)
        : buildLabRoutes(env);

    if (incomingUrl.pathname === '/api/auth/me') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      const identity = await verifyAccessJwt(request, env);
      if (!identity) {
        return jsonResponse({ authenticated: false, name: null, email: null });
      }
      return jsonResponse({
        authenticated: true,
        name: identity.name,
        email: identity.email,
        expiresAt: identity.expiresAt ?? null
      });
    }

    // Sign-in entry point for the "Get your pass" buttons. Cloudflare Access gates /api/* at the edge,
    // so a visitor only reaches this after signing in; the router sends them back to the hub root.
    // The target is fixed on purpose: no query parameter can turn this into an open redirect.
    if (incomingUrl.pathname === '/api/auth/login') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      const identity = await verifyAccessJwt(request, env);
      if (!identity) {
        return jsonResponse({ error: 'ACCESS_UNAUTHORIZED', message: 'Sign in with your pass first.' }, 401);
      }
      return new Response(null, {
        status: 302,
        headers: { Location: '/', 'Cache-Control': 'no-store' }
      });
    }

    // Cookie bridge for real browsers that cannot send Access service-token headers (Claude in Chrome, a Remote Control pane).
    // An agent makes ONE POST carrying the CF-Access-Client-Id/Secret headers; Access verifies them at the edge and injects a
    // Cf-Access-Jwt-Assertion header. If that header is a verified JWT of the E2E service token (never a user or another token),
    // the router hands the same JWT back as the CF_Authorization cookie. Access and verifyAccessJwt already accept that cookie,
    // so the browser stays on the E2E identity (no Turnstile, no lease screen) with no new secret or signing key. The cookie
    // never outlives the JWT (capped at 1 hour) and nothing here is reachable by a user JWT.
    if (incomingUrl.pathname === '/api/auth/e2e-session') {
      if (request.method === 'DELETE') {
        return new Response(null, {
          status: 204,
          headers: { 'Set-Cookie': buildE2eSessionCookie('', 0), 'Cache-Control': 'no-store' }
        });
      }
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      // Only the header Access injected after checking the service-token headers counts, never a cookie the client chose.
      const headerJwt = request.headers.get('Cf-Access-Jwt-Assertion')?.trim() ?? '';
      const identity = headerJwt && isAccessEnforcementEnabled(incomingUrl, env) ? await verifyAccessJwt(request, env) : null;
      if (!identity || !isE2eServiceIdentity(identity, env)) {
        return jsonResponse(
          { error: 'E2E_SERVICE_TOKEN_REQUIRED', message: 'Only the verified E2E Access service token can open a test session.' },
          403
        );
      }
      const expMs = identity.expiresAt ? Date.parse(identity.expiresAt) : NaN;
      const maxAge = Math.min(E2E_SESSION_MAX_SECONDS, Math.floor((expMs - Date.now()) / 1000));
      if (!Number.isFinite(maxAge) || maxAge <= 0) {
        return jsonResponse({ error: 'E2E_SERVICE_TOKEN_REQUIRED', message: 'The service-token JWT has expired.' }, 403);
      }
      const a = assessE2eBypass(request, env);
      exportSecurityEvent(env, ctx, { name: 'e2e.bypass', outcome: 'session_cookie_issued', severity: a.severity, path: incomingUrl.pathname, attrs: { ...a.attrs, 'e2e.surface': 'session_cookie' } });
      return new Response(JSON.stringify({ ok: true, expiresInSeconds: maxAge }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Set-Cookie': buildE2eSessionCookie(headerJwt, maxAge)
        }
      });
    }

    const leaseResponse = await handleLeaseEndpoint(request, incomingUrl, env, routes, ctx);
    if (leaseResponse) {
      return leaseResponse;
    }

    const resolved = resolveUpstream(incomingUrl, routes);
    if (!resolved) {
      return new Response(
        JSON.stringify({
          error: 'LAB_ROUTE_NOT_FOUND',
          path: incomingUrl.pathname,
          available_labs: routes.map((r) => `/${r.slug}`)
        }),
        {
          status: 404,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            traceparent: traceInfo.traceparent
          }
        }
      );
    }

    let verifiedIdentity: AccessJwtIdentity | null = null;
    if (isApiPath(resolved.url.pathname) && isAccessEnforcementEnabled(incomingUrl, env)) {
      verifiedIdentity = await verifyAccessJwt(request, env);
      if (!verifiedIdentity) {
        return jsonResponse(
          {
            error: 'ACCESS_UNAUTHORIZED',
            message: 'Valid Cloudflare Access JWT is required.'
          },
          401
        );
      }
    }

    // Lease id of the granted lease (random, minted by the lease DO, never the lease token). A client-supplied value is never trusted.
    let grantedLeaseId: string | undefined;
    // Enforce single-session lease & quota on API routes for lease-gated labs
    const isE2eServiceToken = isE2eServiceIdentity(verifiedIdentity, env);
    if (
      isApiPath(resolved.url.pathname) &&
      isLabLeaseGated(resolved.route.slug, env) &&
      !isE2eServiceToken
    ) {
      if (!env.LAB_LEASE) {
        return jsonResponse(
          {
            error: 'SERVICE_UNAVAILABLE',
            lab: resolved.route.slug,
            message: 'Lab lease coordinator binding is unavailable.'
          },
          503
        );
      }
      const cookieToken = extractCookieValue(
        request.headers.get('Cookie'),
        getLeaseCookieName(resolved.route.slug)
      );
      const stub = env.LAB_LEASE.get(env.LAB_LEASE.idFromName(resolved.route.slug));
      const consumeRes = await stub.fetch(
        `https://lease.internal/consume?${buildLeaseDoQuery(env)}`,
        {
          method: 'POST',
          headers: cookieToken ? { 'X-Lease-Token': cookieToken } : undefined
        }
      );
      if (!consumeRes.ok) {
        const reason = await consumeRes.clone().json().then((b) => String((b as { error?: string }).error ?? consumeRes.status), () => String(consumeRes.status));
        exportSecurityEvent(env, ctx, { name: 'lease.denied', outcome: 'denied', reason: reason.toLowerCase(), severity: 'info', lab: resolved.route.slug, path: incomingUrl.pathname, attrs: { 'http.status_code': consumeRes.status } });
        return consumeRes;
      }
      const granted = await consumeRes.clone().json().then((b) => (b as { leaseId?: unknown }).leaseId, () => undefined);
      if (typeof granted === 'string' && /^[a-f0-9]{16}$/.test(granted)) grantedLeaseId = granted;
    }
    if (isE2eServiceToken && isApiPath(resolved.url.pathname) && isLabLeaseGated(resolved.route.slug, env)) {
      const a = assessE2eBypass(request, env);
      exportSecurityEvent(env, ctx, { name: 'e2e.bypass', outcome: 'lease_skipped', severity: a.severity, lab: resolved.route.slug, path: incomingUrl.pathname, attrs: { ...a.attrs, 'e2e.surface': 'api' } });
    }
    const sessionId = sanitizeSessionId(
      request.headers.get('X-Session-Id') || incomingUrl.searchParams.get('session')
    );
    const authRedaction = redactAuthHeader(request.headers.get('Authorization'));
    const redactionApplied = authRedaction.changed;

    const headers = new Headers(request.headers);
    headers.set('host', resolved.url.host);
    headers.delete('x-lab-router-secret');
    headers.delete('x-lab-router-token');
    headers.delete('X-Lab-Lease-Id'); // never trust a client value; set below only for a granted lease
    if (grantedLeaseId) headers.set('X-Lab-Lease-Id', grantedLeaseId);
    headers.delete('X-Campus-User-Name');
    headers.delete('X-Campus-User-Email');
    headers.delete('X-Verified-User-Name');
    headers.delete('X-Verified-User-Email');

    if (
      !verifiedIdentity &&
      (request.headers.has('Cf-Access-Jwt-Assertion') ||
        request.headers.get('Cookie')?.includes('CF_Authorization='))
    ) {
      verifiedIdentity = await verifyAccessJwt(request, env);
    }
    if (verifiedIdentity) {
      headers.set('X-Verified-User-Name', verifiedIdentity.name);
      if (verifiedIdentity.email) {
        headers.set('X-Verified-User-Email', verifiedIdentity.email);
      }
    }
    const rawCookie = headers.get('Cookie');
    if (rawCookie) {
      const filteredCookies = rawCookie
        .split(';')
        .map((pair) => pair.trim())
        .filter((pair) => pair && !pair.startsWith('lab_lease_'))
        .join('; ');
      if (filteredCookies) {
        headers.set('Cookie', filteredCookies);
      } else {
        headers.delete('Cookie');
      }
    }
    headers.set('x-forwarded-host', incomingUrl.host);
    headers.set('x-forwarded-proto', 'https');
    // Upstream client span: the lab's server span becomes its child.
    const clientSpanId = randomHex(8);
    const upstreamPeer = upstreamServiceName(resolved.route.slug);
    headers.set('traceparent', `00-${traceInfo.traceId}-${clientSpanId}-01`);
    // Cloud Run's front end replaces `traceparent` with its own span id, which orphans the lab's server span.
    // This copy is left alone, and lab-runtime prefers it (see readTraceparent).
    headers.set('x-0trust-traceparent', `00-${traceInfo.traceId}-${clientSpanId}-01`);
    const upstreamStartMs = Date.now();
    const upstreamStartPerf = performance.now();

    headers.delete('cf-access-client-id');
    headers.delete('cf-access-client-secret');
    if (env.LAB_ROUTER_SIGNING_KEY?.trim()) {
      const routerToken = await signRouterToken({
        signingKeyRaw: env.LAB_ROUTER_SIGNING_KEY,
        aud: resolved.route.slug,
        iss: env.ROUTER_TOKEN_ISSUER,
        ttlSeconds: 60
      });
      headers.set('x-lab-router-token', routerToken);
    } else if (resolved.isCloudRun && env.LAB_ROUTER_SECRET) {
      headers.set('x-lab-router-secret', env.LAB_ROUTER_SECRET);
    }
    if (
      !resolved.isCloudRun &&
      env.CF_ACCESS_SERVICE_TOKEN_ID &&
      env.CF_ACCESS_SERVICE_TOKEN_SECRET
    ) {
      headers.set('CF-Access-Client-Id', env.CF_ACCESS_SERVICE_TOKEN_ID);
      headers.set('CF-Access-Client-Secret', env.CF_ACCESS_SERVICE_TOKEN_SECRET);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: 'manual',
      signal: controller.signal
    };

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    let response: Response;
    try {
      response = await fetch(resolved.url.toString(), init);
    } catch (err) {
      clearTimeout(timeoutId);
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const errorStatus = isTimeout ? 504 : 502;
      if (env.OTLP_ENDPOINT && typeof ctx?.waitUntil === 'function') {
        ctx.waitUntil(
          exportRouterClientSpan(env, {
            traceId: traceInfo.traceId,
            spanId: clientSpanId,
            parentSpanId: traceInfo.spanId,
            method: request.method,
            peerService: upstreamPeer,
            status: errorStatus,
            latencyMs: Math.max(1, Math.round(performance.now() - upstreamStartPerf)),
            startUnixNano: `${upstreamStartMs}000000`,
            endUnixNano: `${Date.now()}000000`,
            errorMessage: isTimeout ? 'upstream timeout' : 'upstream fetch failed'
          })
        );
      }
      const errorCode = isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_FETCH_FAILED';
      const errorMessage = err instanceof Error ? err.message : 'Upstream fetch failed';
      if (env.OTLP_ENDPOINT && typeof ctx?.waitUntil === 'function') {
        const endMs = Date.now();
        const latencyMs = Math.max(1, Math.round(performance.now() - startPerf));
        ctx.waitUntil(
          exportRouterOtlpTelemetry(env, {
            traceId: traceInfo.traceId,
            spanId: traceInfo.spanId,
            parentSpanId: traceInfo.parentSpanId,
            method: request.method,
            pathname: incomingUrl.pathname,
            status: errorStatus,
            latencyMs,
            sessionId,
            labSlug: resolved.route.slug,
            upstreamType: resolved.isCloudRun ? 'cloud_run' : 'pages',
            redactionApplied,
            startUnixNano: `${startMs}000000`,
            endUnixNano: `${endMs}000000`,
            errorMessage
          })
        );
      }

      return new Response(
        JSON.stringify({
          error: errorCode,
          lab: resolved.route.slug,
          trace_id: traceInfo.traceId
        }),
        {
          status: errorStatus,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            traceparent: traceInfo.traceparent
          }
        }
      );
    }
    clearTimeout(timeoutId);

    if (env.OTLP_ENDPOINT && typeof ctx?.waitUntil === 'function') {
      ctx.waitUntil(
        exportRouterClientSpan(env, {
          traceId: traceInfo.traceId,
          spanId: clientSpanId,
          parentSpanId: traceInfo.spanId,
          method: request.method,
          peerService: upstreamPeer,
          status: response.status,
          latencyMs: Math.max(1, Math.round(performance.now() - upstreamStartPerf)),
          startUnixNano: `${upstreamStartMs}000000`,
          endUnixNano: `${Date.now()}000000`
        })
      );
    }

    if (env.OTLP_ENDPOINT && typeof ctx?.waitUntil === 'function') {
      const endMs = Date.now();
      const latencyMs = Math.max(1, Math.round(performance.now() - startPerf));
      ctx.waitUntil(
        exportRouterOtlpTelemetry(env, {
          traceId: traceInfo.traceId,
          spanId: traceInfo.spanId,
          parentSpanId: traceInfo.parentSpanId,
          method: request.method,
          pathname: incomingUrl.pathname,
          status: response.status,
          latencyMs,
          sessionId,
          labSlug: resolved.route.slug,
          upstreamType: resolved.isCloudRun ? 'cloud_run' : 'pages',
          redactionApplied,
          startUnixNano: `${startMs}000000`,
          endUnixNano: `${endMs}000000`
        })
      );
    }

    const responseHeaders = new Headers(response.headers);
    responseHeaders.set('traceparent', traceInfo.traceparent);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders
    });
  }
};
