import type { PluginOption, UserConfig } from 'vite';

export interface CreateLabViteConfigOptions {
  slug: string;
  localDevPort: number;
  apiPort?: number;
  routePath?: string;
  plugins?: PluginOption[];
  outDir?: string;
  sourcemap?: boolean;
  /** Defaults to loopback. Pass '0.0.0.0' only to reach the dev server from another device on a trusted network. */
  host?: string;
}

export function resolveLabApiPort(
  localDevPort: number,
  explicitApiPort?: number
): number {
  if (
    typeof explicitApiPort === 'number' &&
    Number.isFinite(explicitApiPort) &&
    explicitApiPort > 0
  ) {
    return Math.floor(explicitApiPort);
  }
  const envApiPort =
    typeof process !== 'undefined' && process.env?.API_PORT
      ? Number(process.env.API_PORT)
      : NaN;
  if (Number.isFinite(envApiPort) && envApiPort > 0) {
    return Math.floor(envApiPort);
  }
  return localDevPort + 1000;
}

export function createLabViteConfig(options: CreateLabViteConfigOptions): UserConfig {
  const {
    slug,
    localDevPort,
    apiPort,
    routePath,
    plugins = [],
    outDir = 'dist',
    sourcemap = true,
    host = '127.0.0.1'
  } = options;

  const normalizedRoute = routePath
    ? routePath.startsWith('/')
      ? routePath
      : `/${routePath}`
    : `/${slug}`;
  const base = normalizedRoute.endsWith('/') ? normalizedRoute : `${normalizedRoute}/`;
  const resolvedApiPort = resolveLabApiPort(localDevPort, apiPort);
  const previewPort = Math.max(1024, localDevPort - 1000);

  return {
    base,
    plugins,
    server: {
      host,
      port: localDevPort,
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${resolvedApiPort}`,
          changeOrigin: false,
          headers: {
            'x-forwarded-host': `localhost:${localDevPort}`,
            'x-forwarded-proto': 'http'
          }
        }
      }
    },
    preview: {
      host,
      port: previewPort
    },
    build: {
      outDir,
      sourcemap
    }
  };
}
