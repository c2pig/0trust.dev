export interface LabRouteTarget {
  slug: string;
  apiPrefix: string;
  origin: string;
}

const LAB_ROUTES: LabRouteTarget[] = [
  {
    slug: 'workforce-journey',
    apiPrefix: '/api/workforce-journey',
    origin: 'https://0trust-lab-workforce-journey.pages.dev'
  },
  {
    slug: 'agentic-transaction',
    apiPrefix: '/api/agentic-transaction',
    origin: 'https://0trust-lab-agentic-transaction.pages.dev'
  },
  {
    slug: 'data-byok',
    apiPrefix: '/api/data-byok',
    origin: 'https://0trust-lab-data-byok.pages.dev'
  },
  {
    slug: 'resilience-tabletop',
    apiPrefix: '/api/resilience',
    origin: 'https://0trust-lab-resilience-tabletop.pages.dev'
  }
];

function resolveUpstreamUrl(url: URL): URL | null {
  const { pathname, search } = url;

  for (const route of LAB_ROUTES) {
    if (pathname === route.apiPrefix || pathname.startsWith(`${route.apiPrefix}/`)) {
      return new URL(`${pathname}${search}`, route.origin);
    }
  }

  for (const route of LAB_ROUTES) {
    const slugPrefix = `/${route.slug}`;
    if (pathname === slugPrefix || pathname.startsWith(`${slugPrefix}/`)) {
      const strippedPath = pathname.slice(slugPrefix.length) || '/';
      return new URL(`${strippedPath}${search}`, route.origin);
    }
  }

  return null;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const incomingUrl = new URL(request.url);

    if (incomingUrl.pathname === '/' || incomingUrl.pathname === '') {
      return Response.redirect('https://0trust.dev/', 302);
    }

    const upstreamUrl = resolveUpstreamUrl(incomingUrl);
    if (!upstreamUrl) {
      return new Response(
        JSON.stringify({
          error: 'LAB_ROUTE_NOT_FOUND',
          path: incomingUrl.pathname,
          available_labs: LAB_ROUTES.map((r) => `/${r.slug}`)
        }),
        {
          status: 404,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        }
      );
    }

    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.set('x-forwarded-host', incomingUrl.host);
    headers.set('x-forwarded-proto', incomingUrl.protocol.replace(':', ''));

    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: 'manual'
    };

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
    }

    return fetch(upstreamUrl.toString(), init);
  }
};
