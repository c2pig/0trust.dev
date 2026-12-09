import type { AppRoute } from './types';
import { isLegacyLabHost, isWorkbenchHost } from './contracts/hosts.ts';
import { LIVE_LAB_MANIFESTS, type LabManifest } from './contracts/labManifest.ts';

export const INTERNAL_ROUTES = new Set<AppRoute>([
  'home',
  'labs',
  'design-system',
  'new-home',
  'new-lab-hub'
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

export function isNewHubHostName(hostname: string): boolean {
  return hostname === 'new.0trust.dev';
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
    routeParam === 'new-lab-hub' ||
    hash === 'new-lab-hub'
  ) {
    return 'new-lab-hub';
  }

  if (
    (isNewHubHostName(loc.hostname) && (path === '/' || path === '')) ||
    routeParam === 'new-home' ||
    hash === 'new-home'
  ) {
    return 'new-home';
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
