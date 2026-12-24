import type { AppRoute } from './types';
import { isWorkbenchHost } from './contracts/hosts.ts';

export interface LocationLike {
  hostname: string;
  pathname: string;
  search: string;
  hash: string;
}

export function detectRouteFromLocation(loc: LocationLike): AppRoute {
  const hash = loc.hash.replace(/^#/, '');
  const path = loc.pathname;
  const routeParam = new URLSearchParams(loc.search).get('route');

  if (
    (isWorkbenchHost(loc.hostname) && (path === '/' || path === '')) ||
    routeParam === 'workbench-hub' ||
    hash === 'workbench-hub'
  ) {
    return 'workbench-hub';
  }

  // Old bookmarks for the lab directory now lead to the workbench hub.
  if (
    path === '/labs' ||
    path.startsWith('/labs/') ||
    path === '/campus' ||
    path.startsWith('/campus/') ||
    routeParam === 'labs' ||
    routeParam === 'campus' ||
    hash === 'labs' ||
    hash === 'campus'
  ) {
    return 'labs';
  }

  if (hash.includes('design-system') || path.includes('/design-system')) {
    return 'design-system';
  }

  return 'home';
}
