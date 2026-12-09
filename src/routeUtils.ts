import type { AppRoute } from './types';
import { isLegacyLabHost, isWorkbenchHost } from './contracts/hosts.ts';
import { LIVE_LAB_MANIFESTS, type LabManifest } from './contracts/labManifest.ts';

export const INTERNAL_ROUTES = new Set<AppRoute>([
  'home',
  'labs',
  'design-system',
  'workbench-hub'
]);

export interface LocationLike {
  hostname: string;
  pathname: string;
  search: string;
  hash: string;
}

export function isLabHostName(hostname: string): boolean {
  return isLegacyLabHost(hostname);
}

export function isWorkbenchHostName(hostname: string): boolean {
  return isWorkbenchHost(hostname);
}

export function detectRouteFromLocation(loc: LocationLike): AppRoute {
  const hash = loc.hash.replace(/^#/, '');
  const path = loc.pathname;
  const routeParam = new URLSearchParams(loc.search).get('route');

  if (
    (isWorkbenchHostName(loc.hostname) && (path === '/' || path === '')) ||
    routeParam === 'workbench-hub' ||
    hash === 'workbench-hub'
  ) {
    return 'workbench-hub';
  }

  if (
    (isLabHostName(loc.hostname) && (path === '/' || path === '')) ||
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

  for (const labId of Object.keys(LIVE_LAB_MANIFESTS) as LabManifest['id'][]) {
    if (hash.includes(labId) || path.includes(labId)) {
      return labId;
    }
  }

  return 'home';
}
