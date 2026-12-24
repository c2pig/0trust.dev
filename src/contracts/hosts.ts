/**
 * Single registry of public lab hostnames. Every other file that needs a lab host imports from here
 * instead of typing it.
 */
export const LAB_HOSTS = {
  lab: 'lab.0trust.dev'
} as const;

/** Hosts that serve the workbenches and the workbench hub page. */
export function isWorkbenchHost(hostname: string): boolean {
  return hostname === LAB_HOSTS.lab;
}
