import { LIVE_LAB_MANIFESTS } from '../../../src/contracts/labManifest.ts';
import {
  buildResourceAttributes,
  hasJwtSignature,
  parseOrCreateTraceparent,
  postOtlpPayload,
  sanitizeSessionId
} from '../../../functions/api/_telemetry.ts';

export interface LabRouteTarget {
  slug: string;
  apiPrefix: string;
  pagesOrigin: string;
  cloudRunOrigin?: string;
}

export interface Env {
  LAB_ROUTER_SECRET?: string;
  OTLP_ENDPOINT?: string;
  OTLP_AUTH_HEADER?: string;
  ENVIRONMENT?: string;
  CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY?: string;
  CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION?: string;
  CLOUD_RUN_ORIGIN_DATA_BYOK?: string;
  CLOUD_RUN_ORIGIN_RESILIENCE_TABLETOP?: string;
  CLOUD_RUN_ORIGIN_SECOPS_RESILIENCE?: string;
  CLOUD_RUN_ORIGIN_DEVSECOPS_GATEKEEPER?: string;
  CLOUD_RUN_ORIGIN_SASE_TUNNEL?: string;
  CLOUD_RUN_ORIGIN_SECOPS_SOAR?: string;
  CLOUD_RUN_ORIGIN_GRC_COMPLIANCE?: string;
}

export interface ExecutionContextLike {
  waitUntil?: (promise: Promise<unknown>) => void;
}

export interface ResolvedUpstream {
  url: URL;
  isCloudRun: boolean;
  route: LabRouteTarget;
}

type CloudRunOriginKey = Exclude<
  keyof Env,
  'LAB_ROUTER_SECRET' | 'OTLP_ENDPOINT' | 'OTLP_AUTH_HEADER' | 'ENVIRONMENT'
>;

interface BaseLabRoute extends Omit<LabRouteTarget, 'cloudRunOrigin'> {
  cloudRunEnvKey: CloudRunOriginKey;
}

const BASE_LAB_ROUTES: BaseLabRoute[] = Object.values(LIVE_LAB_MANIFESTS).map((manifest) => ({
  slug: manifest.id,
  apiPrefix: manifest.apiPrefix,
  pagesOrigin: `https://${manifest.repo.replace(/^c2pig\//, '')}.pages.dev`,
  cloudRunEnvKey: `CLOUD_RUN_ORIGIN_${manifest.id.replace(/-/g, '_').toUpperCase()}` as CloudRunOriginKey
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

async function exportRouterOtlpSpan(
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
  }
): Promise<void> {
  if (!env.OTLP_ENDPOINT) return;

  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: buildResourceAttributes('0trust-lab-router', env.ENVIRONMENT)
        },
        scopeSpans: [
          {
            scope: { name: 'workers/lab-router/src/index.ts', version: '1.0.0' },
            spans: [
              {
                traceId: details.traceId,
                spanId: details.spanId,
                parentSpanId: details.parentSpanId,
                name: `${details.method} ${details.pathname}`,
                kind: 2,
                startTimeUnixNano: details.startUnixNano,
                endTimeUnixNano: details.endUnixNano,
                attributes: [
                  { key: 'http.method', value: { stringValue: details.method } },
                  { key: 'http.target', value: { stringValue: details.pathname } },
                  { key: 'http.status_code', value: { intValue: details.status } },
                  { key: '0trust.session_id', value: { stringValue: details.sessionId } },
                  { key: '0trust.latency_ms', value: { intValue: details.latencyMs } },
                  { key: '0trust.lab_slug', value: { stringValue: details.labSlug } },
                  { key: '0trust.upstream_type', value: { stringValue: details.upstreamType } },
                  { key: '0trust.redaction_applied', value: { boolValue: details.redactionApplied } }
                ],
                status: { code: details.status >= 500 ? 2 : 1 }
              }
            ]
          }
        ]
      }
    ]
  };

  await postOtlpPayload(env, '/v1/traces', payload);
}

export default {
  async fetch(request: Request, env: Env = {}, ctx?: ExecutionContextLike): Promise<Response> {
    const startMs = Date.now();
    const startPerf = performance.now();
    const incomingUrl = new URL(request.url);

    if (incomingUrl.pathname === '/' || incomingUrl.pathname === '') {
      return Response.redirect('https://0trust.dev/', 302);
    }

    const routes = buildLabRoutes(env);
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
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        }
      );
    }

    const traceInfo = parseOrCreateTraceparent(request.headers.get('traceparent'));
    const sessionId = sanitizeSessionId(
      request.headers.get('X-Session-Id') || incomingUrl.searchParams.get('session')
    );
    const redactionApplied = hasJwtSignature(request.headers.get('Authorization'));

    const headers = new Headers(request.headers);
    headers.set('host', resolved.url.host);
    headers.delete('x-lab-router-secret');
    headers.set('x-forwarded-host', incomingUrl.host);
    headers.set('x-forwarded-proto', 'https');
    headers.set('traceparent', traceInfo.traceparent);

    if (resolved.isCloudRun && env.LAB_ROUTER_SECRET) {
      headers.set('x-lab-router-secret', env.LAB_ROUTER_SECRET);
    }

    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: 'manual'
    };

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    const response = await fetch(resolved.url.toString(), init);

    if (env.OTLP_ENDPOINT && typeof ctx?.waitUntil === 'function') {
      const endMs = Date.now();
      const latencyMs = Math.max(1, Math.round(performance.now() - startPerf));
      ctx.waitUntil(
        exportRouterOtlpSpan(env, {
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

    return response;
  }
};
