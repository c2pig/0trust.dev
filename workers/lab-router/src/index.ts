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

interface BaseLabRoute extends Omit<LabRouteTarget, 'cloudRunOrigin'> {
  cloudRunEnvKey: Exclude<keyof Env, 'LAB_ROUTER_SECRET' | 'OTLP_ENDPOINT' | 'OTLP_AUTH_HEADER' | 'ENVIRONMENT'>;
}

const BASE_LAB_ROUTES: BaseLabRoute[] = [
  {
    slug: 'workforce-journey',
    apiPrefix: '/api/workforce-journey',
    pagesOrigin: 'https://0trust-lab-workforce-journey.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_WORKFORCE_JOURNEY'
  },
  {
    slug: 'agentic-transaction',
    apiPrefix: '/api/agentic-transaction',
    pagesOrigin: 'https://0trust-lab-agentic-transaction.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_AGENTIC_TRANSACTION'
  },
  {
    slug: 'data-byok',
    apiPrefix: '/api/data-byok',
    pagesOrigin: 'https://0trust-lab-data-byok.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_DATA_BYOK'
  },
  {
    slug: 'resilience-tabletop',
    apiPrefix: '/api/resilience',
    pagesOrigin: 'https://0trust-lab-resilience-tabletop.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_RESILIENCE_TABLETOP'
  },
  {
    slug: 'secops-resilience',
    apiPrefix: '/api/secops-resilience',
    pagesOrigin: 'https://0trust-lab-secops-resilience.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_SECOPS_RESILIENCE'
  },
  {
    slug: 'devsecops-gatekeeper',
    apiPrefix: '/api/devsecops-gatekeeper',
    pagesOrigin: 'https://0trust-lab-devsecops-gatekeeper.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_DEVSECOPS_GATEKEEPER'
  },
  {
    slug: 'sase-tunnel',
    apiPrefix: '/api/sase-tunnel',
    pagesOrigin: 'https://0trust-lab-sase-tunnel.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_SASE_TUNNEL'
  },
  {
    slug: 'secops-soar',
    apiPrefix: '/api/secops-soar',
    pagesOrigin: 'https://0trust-lab-secops-soar.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_SECOPS_SOAR'
  },
  {
    slug: 'grc-compliance',
    apiPrefix: '/api/grc-compliance',
    pagesOrigin: 'https://0trust-lab-grc-compliance.pages.dev',
    cloudRunEnvKey: 'CLOUD_RUN_ORIGIN_GRC_COMPLIANCE'
  }
];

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

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function parseOrCreateTraceparent(incoming: string | null): {
  traceparent: string;
  traceId: string;
  parentSpanId?: string;
  edgeSpanId: string;
} {
  const edgeSpanId = randomHex(8);
  if (incoming) {
    const match = incoming.trim().match(/^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i);
    if (match) {
      const traceId = match[1].toLowerCase();
      const parentSpanId = match[2].toLowerCase();
      if (!/^0+$/.test(traceId) && !/^0+$/.test(parentSpanId)) {
        return {
          traceparent: `00-${traceId}-${edgeSpanId}-01`,
          traceId,
          parentSpanId,
          edgeSpanId
        };
      }
    }
  }
  const traceId = randomHex(16);
  return {
    traceparent: `00-${traceId}-${edgeSpanId}-01`,
    traceId,
    edgeSpanId
  };
}

function sanitizeSessionId(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return 'demo-visitor';
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || 'demo-visitor';
}

function hasJwtSignature(input: string | null): boolean {
  if (!input) return false;
  return /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/.test(input);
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
  const endpoint = env.OTLP_ENDPOINT.replace(/\/$/, '') + '/v1/traces';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (env.OTLP_AUTH_HEADER) {
    headers['Authorization'] = env.OTLP_AUTH_HEADER;
  }

  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: [
            { key: 'service.name', value: { stringValue: '0trust-lab-router' } },
            { key: 'deployment.environment', value: { stringValue: env.ENVIRONMENT || 'production' } }
          ]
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

  try {
    await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
  } catch {
    // Non-blocking best-effort OTLP export; never fail user request
  }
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
          spanId: traceInfo.edgeSpanId,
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
