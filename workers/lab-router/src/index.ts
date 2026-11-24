export interface LabRouteTarget {
  slug: string;
  apiPrefix: string;
  pagesOrigin: string;
  cloudRunOrigin?: string;
}

export interface Env {
  LAB_ROUTER_SECRET?: string;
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

export interface ResolvedUpstream {
  url: URL;
  isCloudRun: boolean;
  route: LabRouteTarget;
}

interface BaseLabRoute extends Omit<LabRouteTarget, 'cloudRunOrigin'> {
  cloudRunEnvKey: Exclude<keyof Env, 'LAB_ROUTER_SECRET'>;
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

export default {
  async fetch(request: Request, env: Env = {}): Promise<Response> {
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

    const headers = new Headers(request.headers);
    headers.set('host', resolved.url.host);
    headers.delete('x-lab-router-secret');
    headers.set('x-forwarded-host', incomingUrl.host);
    headers.set('x-forwarded-proto', 'https');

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

    return fetch(resolved.url.toString(), init);
  }
};
