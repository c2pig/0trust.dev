#!/usr/bin/env node
/**
 * 0trust.dev Multi-Repo Developer Workspace CLI
 *
 * Clones accessible c2pig/* repositories, validates ~/.npmrc & repo .npmrc
 * for @c2pig:registry=https://npm.pkg.github.com auth, links local
 * @c2pig/{lab-contracts,lab-shell,lab-runtime} packages, and runs the local
 * router + multiple standalone labs on non-colliding ports.
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const HUB_ROOT = path.resolve(__dirname, '..');

export const UPSTREAM_AND_TEMPLATE_REPOS = [
  'c2pig/0trust-lab-template',
  'c2pig/managed-infrastructure',
  'c2pig/iam-demo',
  'c2pig/cross-cloud-agent-identity',
  'c2pig/agent-governance',
  'c2pig/now-erp-overlay-app',
  'c2pig/0trust-lab3-agent-sample'
];

export const SHARED_PACKAGE_NAMES = [
  { name: '@c2pig/lab-contracts', dir: 'lab-contracts' },
  { name: '@c2pig/lab-shell', dir: 'lab-shell' },
  { name: '@c2pig/lab-runtime', dir: 'lab-runtime' }
];

export function printHelp() {
  console.log(`Usage: node scripts/dev-workspace.mjs [options]

Options:
  --dir <path>            Target workspace directory (default: parent of 0trust.dev)
  --repos <list>          Comma-separated lab slugs or repo names (e.g. data-byok,secops-soar)
  --include-upstream      Also clone template, managed-infrastructure, and upstream pillar repos
  --skip-clone            Skip cloning; operate on existing checkouts in --dir
  --link-packages         Link local packages/@c2pig/* into target lab repos
  --run                   Run local router + selected labs on non-colliding ports
  --router-port <port>    Local router port when --run is used (default: 8787)
  --hub-port <port>       Local hub Vite port when --run is used (default: 5173)
  --no-hub                Do not start the hub Vite server when --run is used
  --dry-run               Print planned operations without modifying disk or spawning servers
  -h, --help              Show this help message
`);
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  const opts = {
    dir: path.resolve(HUB_ROOT, '..'),
    repos: [],
    includeUpstream: false,
    skipClone: false,
    linkPackages: false,
    run: false,
    routerPort: 8787,
    hubPort: 5173,
    noHub: false,
    dryRun: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--skip-clone') {
      opts.skipClone = true;
    } else if (arg === '--link-packages') {
      opts.linkPackages = true;
    } else if (arg === '--include-upstream') {
      opts.includeUpstream = true;
    } else if (arg === '--run') {
      opts.run = true;
    } else if (arg === '--no-hub') {
      opts.noHub = true;
    } else if (arg === '--dir' && argv[i + 1]) {
      opts.dir = path.resolve(argv[++i]);
    } else if (arg.startsWith('--dir=')) {
      opts.dir = path.resolve(arg.slice('--dir='.length));
    } else if (arg === '--repos' && argv[i + 1]) {
      opts.repos = argv[++i]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--repos=')) {
      opts.repos = arg
        .slice('--repos='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === '--router-port' && argv[i + 1]) {
      opts.routerPort = Number(argv[++i]);
    } else if (arg.startsWith('--router-port=')) {
      opts.routerPort = Number(arg.slice('--router-port='.length));
    } else if (arg === '--hub-port' && argv[i + 1]) {
      opts.hubPort = Number(argv[++i]);
    } else if (arg.startsWith('--hub-port=')) {
      opts.hubPort = Number(arg.slice('--hub-port='.length));
    } else {
      throw new Error(`Unknown or incomplete option: ${arg}`);
    }
  }

  if (!Number.isInteger(opts.routerPort) || opts.routerPort < 1024 || opts.routerPort > 65535) {
    throw new Error(`Invalid --router-port: ${opts.routerPort}`);
  }
  if (!Number.isInteger(opts.hubPort) || opts.hubPort < 1024 || opts.hubPort > 65535) {
    throw new Error(`Invalid --hub-port: ${opts.hubPort}`);
  }

  return opts;
}

export async function loadLabManifests(hubRoot = HUB_ROOT) {
  const tsPath = path.join(hubRoot, 'src/contracts/labManifest.ts');
  const source = fs.readFileSync(tsPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), '0trust-dev-ws-'));
  const tmpFile = path.join(tmpDir, 'labManifest.mjs');
  fs.writeFileSync(tmpFile, transpiled, 'utf8');
  try {
    const mod = await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
    return mod.LIVE_LAB_MANIFESTS;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function isPlaceholderToken(val) {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (/^(YOUR_|REPLACE_|<|xxx|ghp_xxx)/i.test(trimmed)) return true;
  return false;
}

function parseNpmrcAuth(content, env) {
  const lines = content.split(/\r?\n/);
  let hasRegistryLine = false;
  let hasAuthToken = false;
  let usesEnvVar = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    if (/^@c2pig:registry\s*=\s*https:\/\/npm\.pkg\.github\.com\/?$/i.test(line)) {
      hasRegistryLine = true;
    }
    const tokenMatch = line.match(/^\/\/npm\.pkg\.github\.com\/:_authToken\s*=\s*(.+)$/i);
    if (tokenMatch) {
      const tokenExpr = tokenMatch[1].trim();
      const envMatch = tokenExpr.match(/^\$\{([A-Z0-9_]+)\}$/);
      if (envMatch) {
        usesEnvVar = true;
        const envVal = env[envMatch[1]] || '';
        if (!isPlaceholderToken(envVal)) {
          hasAuthToken = true;
        }
      } else if (!isPlaceholderToken(tokenExpr)) {
        hasAuthToken = true;
      }
    }
  }

  return { hasRegistryLine, hasAuthToken, usesEnvVar };
}

export function checkNpmrcConfig(options = {}) {
  const homeDir = options.homeDir ?? os.homedir();
  const repoDirs = options.repoDirs ?? [];
  const env = options.env ?? process.env;

  const homeNpmrcPath = path.join(homeDir, '.npmrc');
  const homeExists = fs.existsSync(homeNpmrcPath);
  const homeParsed = homeExists
    ? parseNpmrcAuth(fs.readFileSync(homeNpmrcPath, 'utf8'), env)
    : { hasRegistryLine: false, hasAuthToken: false, usesEnvVar: false };

  const repoResults = repoDirs.map((dir) => {
    const p = path.join(dir, '.npmrc');
    const exists = fs.existsSync(p);
    const parsed = exists
      ? parseNpmrcAuth(fs.readFileSync(p, 'utf8'), env)
      : { hasRegistryLine: false, hasAuthToken: false, usesEnvVar: false };
    return { dir, path: p, exists, ...parsed };
  });

  const hasRegistry =
    homeParsed.hasRegistryLine || repoResults.some((r) => r.hasRegistryLine);
  const hasAuth =
    homeParsed.hasAuthToken || repoResults.some((r) => r.hasAuthToken);

  const missingReasons = [];
  if (!hasRegistry) {
    missingReasons.push('Missing @c2pig:registry=https://npm.pkg.github.com in ~/.npmrc or repo .npmrc.');
  }
  if (!hasAuth) {
    missingReasons.push(
      'Missing valid //npm.pkg.github.com/:_authToken in ~/.npmrc (or NODE_AUTH_TOKEN env var).'
    );
  }

  const instructions =
    missingReasons.length > 0
      ? [
          'Configure GitHub Packages read access (never commit tokens to git):',
          '  1. Create a classic or fine-grained GitHub PAT with read:packages scope.',
          '  2. Add to ~/.npmrc (chmod 600 ~/.npmrc):',
          '       @c2pig:registry=https://npm.pkg.github.com',
          '       //npm.pkg.github.com/:_authToken=<YOUR_READ_PACKAGES_PAT>',
          '     Or export NODE_AUTH_TOKEN=<YOUR_READ_PACKAGES_PAT> when using repo .npmrc.'
        ].join('\n')
      : '';

  return {
    ok: missingReasons.length === 0,
    homeNpmrcPath,
    homeExists,
    hasRegistry,
    hasAuth,
    repoResults,
    missingReasons,
    instructions
  };
}

export function resolveSelectedManifests(manifests, repoFilter = []) {
  const all = Object.values(manifests);
  if (!repoFilter || repoFilter.length === 0) {
    return all;
  }

  const normalized = new Set(repoFilter.map((r) => r.replace(/^c2pig\//, '').toLowerCase()));
  const matched = all.filter((m) => {
    const shortRepo = m.repo.replace(/^c2pig\//, '').toLowerCase();
    return normalized.has(m.id.toLowerCase()) || normalized.has(shortRepo);
  });

  if (matched.length === 0) {
    throw new Error(`No lab manifests matched --repos=${repoFilter.join(',')}`);
  }
  return matched;
}

export function allocateWorkspacePorts(manifests, options = {}) {
  const routerPort = options.routerPort ?? 8787;
  const hubPort = options.hubPort ?? 5173;
  const includeHub = options.includeHub ?? true;
  const selected = resolveSelectedManifests(manifests, options.repoFilter);

  const usedPorts = new Map();
  const reserve = (port, label) => {
    if (usedPorts.has(port)) {
      throw new Error(
        `Port collision on ${port}: ${usedPorts.get(port)} conflicts with ${label}`
      );
    }
    usedPorts.set(port, label);
  };

  reserve(routerPort, 'local-router');
  if (includeHub) {
    reserve(hubPort, '0trust.dev (hub)');
  }

  const labs = selected.map((manifest) => {
    const webPort = manifest.localDevPort;
    const apiPort = webPort + 1000;
    const previewPort = Math.max(1024, webPort - 1000);
    reserve(webPort, `${manifest.id}:web`);
    reserve(apiPort, `${manifest.id}:api`);
    return {
      id: manifest.id,
      repo: manifest.repo,
      shortRepo: manifest.repo.replace(/^c2pig\//, ''),
      routePath: manifest.routePath,
      apiPrefix: manifest.apiPrefix,
      webPort,
      apiPort,
      previewPort
    };
  });

  return {
    routerPort,
    hubPort: includeHub ? hubPort : null,
    labs
  };
}

export function buildClonePlan({
  manifests,
  targetDir,
  repoFilter = [],
  includeUpstream = false
}) {
  const selectedLabs = resolveSelectedManifests(manifests, repoFilter);
  const repos = selectedLabs.map((m) => ({
    fullRepo: m.repo,
    name: m.repo.replace(/^c2pig\//, ''),
    kind: 'lab',
    labId: m.id
  }));

  if (includeUpstream) {
    for (const fullRepo of UPSTREAM_AND_TEMPLATE_REPOS) {
      const name = fullRepo.replace(/^c2pig\//, '');
      if (
        repoFilter.length === 0 ||
        repoFilter.some((r) => r.replace(/^c2pig\//, '').toLowerCase() === name.toLowerCase())
      ) {
        repos.push({ fullRepo, name, kind: 'upstream', labId: null });
      }
    }
  }

  return repos.map((entry) => {
    const targetPath = path.join(targetDir, entry.name);
    return {
      ...entry,
      targetPath,
      exists: fs.existsSync(targetPath)
    };
  });
}

async function isRepoAccessible(fullRepo, { ghToken, fetchImpl = globalThis.fetch } = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': '0trust-dev-workspace'
  };
  if (ghToken) {
    headers.Authorization = `Bearer ${ghToken}`;
  }
  try {
    const res = await fetchImpl(`https://api.github.com/repos/${fullRepo}`, { headers });
    if (res.ok) return true;
  } catch {
    // Fall back to gh CLI check below if network/token differs
  }

  const ghProbe = spawnSync('gh', ['repo', 'view', fullRepo, '--json', 'name'], {
    stdio: 'ignore'
  });
  return ghProbe.status === 0;
}

export async function executeClonePlan(plan, options = {}) {
  const dryRun = Boolean(options.dryRun);
  const ghToken = options.ghToken ?? (process.env.GH_READ_TOKEN || process.env.GITHUB_TOKEN || '');
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const results = [];

  for (const item of plan) {
    if (item.exists) {
      results.push({ ...item, action: 'exists' });
      continue;
    }

    if (dryRun) {
      results.push({ ...item, action: 'would-clone' });
      continue;
    }

    const accessible = await isRepoAccessible(item.fullRepo, { ghToken, fetchImpl });
    if (!accessible) {
      console.warn(`SKIP (private/inaccessible without auth): ${item.fullRepo}`);
      results.push({ ...item, action: 'skipped-inaccessible' });
      continue;
    }

    fs.mkdirSync(path.dirname(item.targetPath), { recursive: true });
    const url = `https://github.com/${item.fullRepo}.git`;
    const cloned = spawnSync('git', ['clone', '--depth', '1', url, item.targetPath], {
      stdio: 'inherit'
    });
    if (cloned.status !== 0) {
      console.warn(`SKIP (git clone failed): ${item.fullRepo}`);
      results.push({ ...item, action: 'clone-failed' });
    } else {
      results.push({ ...item, action: 'cloned' });
    }
  }

  return results;
}

export function linkSharedPackages({ hubRoot = HUB_ROOT, targetDirs, dryRun = false }) {
  const linked = [];
  for (const pkg of SHARED_PACKAGE_NAMES) {
    const pkgDir = path.join(hubRoot, 'packages', pkg.dir);
    if (!fs.existsSync(pkgDir)) {
      throw new Error(`Missing shared package directory: ${pkgDir}`);
    }
    if (!dryRun && !fs.existsSync(path.join(pkgDir, 'dist'))) {
      const built = spawnSync('npm', ['run', 'build'], { cwd: pkgDir, stdio: 'inherit' });
      if (built.status !== 0) {
        throw new Error(`Failed to build ${pkg.name}`);
      }
    }
  }

  for (const repoDir of targetDirs) {
    if (!fs.existsSync(repoDir)) continue;
    const scopeDir = path.join(repoDir, 'node_modules', '@c2pig');
    if (dryRun) {
      linked.push({ repoDir, mode: 'dry-run' });
      continue;
    }
    fs.mkdirSync(scopeDir, { recursive: true });
    for (const pkg of SHARED_PACKAGE_NAMES) {
      const srcDir = path.join(hubRoot, 'packages', pkg.dir);
      const destDir = path.join(scopeDir, pkg.dir);
      fs.rmSync(destDir, { recursive: true, force: true });
      fs.symlinkSync(srcDir, destDir, 'dir');
    }
    linked.push({ repoDir, mode: 'symlink' });
  }

  return linked;
}

function forwardHttpRequest(req, res, targetUrl, extraHeaders = {}) {
  const upstreamUrl = new URL(targetUrl);
  const proxyReq = http.request(
    {
      hostname: upstreamUrl.hostname,
      port: upstreamUrl.port,
      path: `${upstreamUrl.pathname}${upstreamUrl.search}`,
      method: req.method,
      headers: {
        ...req.headers,
        host: upstreamUrl.host,
        ...extraHeaders
      }
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: 'LOCAL_UPSTREAM_UNREACHABLE', message: err.message }));
  });
  req.pipe(proxyReq);
}

export function startLocalRouterServer({ routerPort, hubPort, labs }) {
  const server = http.createServer((req, res) => {
    const incomingUrl = new URL(req.url || '/', `http://127.0.0.1:${routerPort}`);
    const { pathname, search } = incomingUrl;

    if (pathname === '/api/auth/me') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify({ authenticated: false, name: null, email: null }));
      return;
    }

    const leaseMatch = pathname.match(/^\/api\/lease\/([a-z0-9-]+)\/(status|acquire|release)$/);
    if (leaseMatch) {
      const [, slug] = leaseMatch;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ enabled: false, lab: slug, state: 'available' }));
      return;
    }

    for (const lab of labs) {
      if (pathname === lab.apiPrefix || pathname.startsWith(`${lab.apiPrefix}/`)) {
        forwardHttpRequest(req, res, `http://127.0.0.1:${lab.apiPort}${pathname}${search}`, {
          'x-forwarded-host': `localhost:${routerPort}`,
          'x-forwarded-proto': 'http'
        });
        return;
      }
    }

    for (const lab of labs) {
      if (pathname === lab.routePath || pathname.startsWith(`${lab.routePath}/`)) {
        const stripped = (pathname.slice(lab.routePath.length) || '/').replace(/^\/+/, '/');
        if (stripped === '/api' || stripped.startsWith('/api/')) {
          forwardHttpRequest(req, res, `http://127.0.0.1:${lab.apiPort}${stripped}${search}`, {
            'x-forwarded-host': `localhost:${routerPort}`,
            'x-forwarded-proto': 'http'
          });
          return;
        }
        forwardHttpRequest(req, res, `http://127.0.0.1:${lab.webPort}${pathname}${search}`);
        return;
      }
    }

    if (hubPort) {
      forwardHttpRequest(req, res, `http://127.0.0.1:${hubPort}${pathname}${search}`);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        error: 'LAB_ROUTE_NOT_FOUND',
        path: pathname,
        available_labs: labs.map((l) => l.routePath)
      })
    );
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(routerPort, '127.0.0.1', () => resolve(server));
  });
}

function resolveBin(repoDir, binName) {
  const localBin = path.join(repoDir, 'node_modules', '.bin', binName);
  if (fs.existsSync(localBin)) return localBin;
  const hubBin = path.join(HUB_ROOT, 'node_modules', '.bin', binName);
  if (fs.existsSync(hubBin)) return hubBin;
  return binName;
}

export async function runLocalWorkspace({ allocation, workspaceDir, dryRun = false }) {
  if (dryRun) {
    console.log('[dry-run] Would start local router and labs:', JSON.stringify(allocation, null, 2));
    return { children: [], server: null };
  }

  const children = [];
  const spawnLogged = (label, cmd, args, cwd, extraEnv = {}) => {
    const child = spawn(cmd, args, {
      cwd,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stdout?.on('data', (chunk) => process.stdout.write(`[${label}] ${chunk}`));
    child.stderr?.on('data', (chunk) => process.stderr.write(`[${label}] ${chunk}`));
    children.push(child);
    return child;
  };

  if (allocation.hubPort) {
    const viteBin = resolveBin(HUB_ROOT, 'vite');
    spawnLogged(
      'hub-web',
      viteBin,
      ['--host', '127.0.0.1', '--port', String(allocation.hubPort), '--strictPort'],
      HUB_ROOT
    );
  }

  for (const lab of allocation.labs) {
    const labDir = path.join(workspaceDir, lab.shortRepo);
    if (!fs.existsSync(labDir)) {
      console.warn(`SKIP --run for missing directory: ${labDir}`);
      continue;
    }
    const viteBin = resolveBin(labDir, 'vite');
    const tsxBin = resolveBin(labDir, 'tsx');
    spawnLogged(
      `${lab.id}-web`,
      viteBin,
      ['--host', '127.0.0.1', '--port', String(lab.webPort), '--strictPort'],
      labDir,
      { API_PORT: String(lab.apiPort) }
    );
    if (fs.existsSync(path.join(labDir, 'server', 'index.ts'))) {
      spawnLogged(
        `${lab.id}-api`,
        tsxBin,
        ['server/index.ts'],
        labDir,
        {
          API_PORT: String(lab.apiPort),
          PORT: String(lab.apiPort),
          ENVIRONMENT: 'development',
          KV_BACKEND: 'memory',
          LAB_SLUG: lab.id
        }
      );
    }
  }

  const server = await startLocalRouterServer(allocation);
  console.log(`\nLocal router listening on http://127.0.0.1:${allocation.routerPort}`);
  if (allocation.hubPort) {
    console.log(`  Hub UI:    http://127.0.0.1:${allocation.hubPort}/`);
  }
  for (const lab of allocation.labs) {
    console.log(
      `  ${lab.id}: web=http://127.0.0.1:${lab.webPort}${lab.routePath}/ api=http://127.0.0.1:${lab.apiPort} routed=http://127.0.0.1:${allocation.routerPort}${lab.routePath}/`
    );
  }

  const shutdown = () => {
    server.close();
    for (const child of children) {
      child.kill('SIGTERM');
    }
  };
  process.on('SIGINT', () => {
    shutdown();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    shutdown();
    process.exit(0);
  });

  return { children, server };
}

export async function main(argv = process.argv.slice(2)) {
  const opts = parseCliArgs(argv);
  if (opts.help) {
    printHelp();
    return { exitCode: 0 };
  }

  const manifests = await loadLabManifests(HUB_ROOT);
  const clonePlan = buildClonePlan({
    manifests,
    targetDir: opts.dir,
    repoFilter: opts.repos,
    includeUpstream: opts.includeUpstream
  });

  const npmrc = checkNpmrcConfig({
    repoDirs: [HUB_ROOT, ...clonePlan.filter((c) => c.exists).map((c) => c.targetPath)]
  });
  if (!npmrc.ok) {
    console.warn(`[npmrc] Warning: ${npmrc.missingReasons.join(' ')}`);
    console.warn(npmrc.instructions);
  } else {
    console.log('[npmrc] OK: @c2pig GitHub Packages registry and auth token configured.');
  }

  const allocation = allocateWorkspacePorts(manifests, {
    repoFilter: opts.repos,
    routerPort: opts.routerPort,
    hubPort: opts.hubPort,
    includeHub: !opts.noHub
  });

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          workspaceDir: opts.dir,
          npmrc: { ok: npmrc.ok, hasRegistry: npmrc.hasRegistry, hasAuth: npmrc.hasAuth },
          clonePlan: opts.skipClone ? [] : clonePlan,
          linkPackages: opts.linkPackages,
          ports: allocation
        },
        null,
        2
      )
    );
    return { exitCode: 0, npmrc, clonePlan, allocation };
  }

  let cloneResults = [];
  if (!opts.skipClone) {
    cloneResults = await executeClonePlan(clonePlan, { dryRun: opts.dryRun });
  }

  if (opts.linkPackages) {
    const targetDirs = clonePlan
      .filter((c) => c.kind === 'lab')
      .map((c) => c.targetPath);
    const linked = linkSharedPackages({ hubRoot: HUB_ROOT, targetDirs, dryRun: opts.dryRun });
    console.log(`[link-packages] Linked @c2pig/* into ${linked.length} lab repo(s).`);
  }

  if (opts.run) {
    await runLocalWorkspace({ allocation, workspaceDir: opts.dir, dryRun: opts.dryRun });
  }

  return { exitCode: 0, npmrc, clonePlan, cloneResults, allocation };
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`[dev-workspace] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
