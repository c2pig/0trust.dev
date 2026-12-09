/**
 * Single registry of public lab hostnames and which route set each one serves.
 * Every other file that needs a lab host imports from here instead of typing it.
 */
export const LAB_HOSTS = {
  lab: 'lab.0trust.dev',
  oldLab: 'old-lab.0trust.dev',
  newLab: 'new-lab.0trust.dev'
} as const;

export type LabRouteSet = 'legacy' | 'workbench';

/** Each hostname serves exactly one route set. */
export const LAB_HOST_ROUTE_SETS: Readonly<Record<string, LabRouteSet>> = {
  [LAB_HOSTS.lab]: 'workbench',
  [LAB_HOSTS.oldLab]: 'legacy',
  [LAB_HOSTS.newLab]: 'workbench'
};

export function routeSetForHost(hostname: string): LabRouteSet {
  return LAB_HOST_ROUTE_SETS[hostname] ?? 'legacy';
}

/** Hosts that serve the nine legacy labs (and the legacy lab directory page). */
export function isLegacyLabHost(hostname: string): boolean {
  return LAB_HOST_ROUTE_SETS[hostname] === 'legacy';
}

/** Hosts that serve the workbenches and the workbench hub page. */
export function isWorkbenchHost(hostname: string): boolean {
  return LAB_HOST_ROUTE_SETS[hostname] === 'workbench';
}
